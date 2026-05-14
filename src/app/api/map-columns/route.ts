import { requireBearerUser } from "@/lib/api-auth";
import type { ColumnMapping } from "@/types/column-mapping";
import OpenAI from "openai";
import { NextResponse } from "next/server";

function extractJsonObject(content: string): string {
  const t = content.trim();
  const fenced = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced?.[1]) return fenced[1].trim();
  return t;
}

export async function POST(request: Request) {
  const auth = await requireBearerUser(request);
  if (auth.response) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const csvPreview =
    typeof body === "object" &&
    body !== null &&
    "csvPreview" in body &&
    typeof (body as { csvPreview: unknown }).csvPreview === "string"
      ? (body as { csvPreview: string }).csvPreview.trim()
      : "";

  if (!csvPreview) {
    return NextResponse.json(
      { error: "csvPreview must be a non-empty string (first two CSV rows)." },
      { status: 400 },
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not configured on the server." },
      { status: 503 },
    );
  }

  const openai = new OpenAI({ apiKey });

  const prompt = `You are a CSV schema assistant for a trading journal app.

You will receive the first two LOGICAL rows of a broker-exported CSV, serialized as standard comma-separated values (fields may be quoted).
Line 1 = header names (use these strings EXACTLY as they appear).
Line 2 = one example data row.

Return ONLY valid JSON (no markdown, no commentary) with this shape:
{"symbol":"<header_for_instrument_or_ticker>","pnl":"<header_for_profit_loss_or_net_change>","side":"<header_for_direction_or_empty_string>"}

Rules:
- Keys must be symbol, pnl, side.
- Values must be EXACT header strings copied from line 1 (case-sensitive), or "" for side if there is no usable direction column.
- Prefer columns that represent NET PnL / profit / loss / amount / PL over gross metrics.
- For side, prefer columns like Side, Action, Type, Direction (Buy/Sell, Long/Short, etc.). If none exists, use "".

CSV preview:
---
${csvPreview}
---`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content:
            "You output ONLY compact JSON objects for column mapping. Never include prose.",
        },
        { role: "user", content: prompt },
      ],
      max_tokens: 220,
      temperature: 0.2,
      response_format: { type: "json_object" },
    });

    const raw =
      completion.choices[0]?.message?.content?.trim() ?? "{}";
    let parsed: unknown;
    try {
      parsed = JSON.parse(extractJsonObject(raw));
    } catch {
      return NextResponse.json(
        { error: "Model returned non-JSON mapping." },
        { status: 502 },
      );
    }

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof (parsed as { symbol?: unknown }).symbol !== "string" ||
      typeof (parsed as { pnl?: unknown }).pnl !== "string"
    ) {
      return NextResponse.json(
        { error: "Invalid mapping shape from model." },
        { status: 502 },
      );
    }

    const mapping: ColumnMapping = {
      symbol: (parsed as { symbol: string }).symbol,
      pnl: (parsed as { pnl: string }).pnl,
      side:
        typeof (parsed as { side?: unknown }).side === "string"
          ? (parsed as { side: string }).side
          : "",
    };

    return NextResponse.json({ mapping });
  } catch (e) {
    const message = e instanceof Error ? e.message : "OpenAI request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
