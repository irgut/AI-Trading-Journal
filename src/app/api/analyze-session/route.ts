import { fetchTradingGoalContext, goalLensSystemAppend } from "@/lib/ai-goal-context";
import { requireBearerUser } from "@/lib/api-auth";
import OpenAI from "openai";
import { NextResponse } from "next/server";

type IncomingTrade = {
  symbol?: unknown;
  side?: unknown;
  pnl?: unknown;
};

function extractJsonObject(content: string): string {
  const t = content.trim();
  const fenced = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced?.[1]) return fenced[1].trim();
  return t;
}

function topTradesByAbsPnl(trades: IncomingTrade[], limit: number): IncomingTrade[] {
  const scored = trades.map((t, idx) => {
    const pnl = Number(t.pnl);
    const abs = Number.isFinite(pnl) ? Math.abs(pnl) : 0;
    return { t, abs, idx };
  });
  scored.sort((a, b) => b.abs - a.abs || a.idx - b.idx);
  return scored.slice(0, limit).map((s) => s.t);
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

  if (
    typeof body !== "object" ||
    body === null ||
    !("trades" in body) ||
    !Array.isArray((body as { trades: unknown }).trades)
  ) {
    return NextResponse.json(
      { error: "Expected body.trades as an array." },
      { status: 400 },
    );
  }

  const tradesRaw = (body as { trades: IncomingTrade[] }).trades;
  const rawBody = body as Record<string, unknown>;
  const sessionEmotion =
    typeof rawBody.sessionEmotion === "string"
      ? rawBody.sessionEmotion
      : "unknown";

  if (tradesRaw.length === 0) {
    return NextResponse.json(
      { error: "trades array must not be empty." },
      { status: 400 },
    );
  }

  const modelSubset = topTradesByAbsPnl(tradesRaw, 20);

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not configured on the server." },
      { status: 503 },
    );
  }

  const tradingGoal = await fetchTradingGoalContext(
    auth.accessToken,
    auth.user.id,
  );

  const openai = new OpenAI({ apiKey });

  const goalHeader =
    tradingGoal !== null
      ? `Based on your goal of ${tradingGoal}, synthesize this session:\n\n`
      : "";

  const prompt = `${goalHeader}You are an elite trading psychologist analyzing ONE SESSION (many executions).

Session sentiment tag reported by the trader: "${sessionEmotion}"

Below are up to 20 trades from this session (chosen by largest absolute P&L to capture what moved the book):

${JSON.stringify(modelSubset)}

Tasks:
1) Write a concise **Daily Executive Summary** for this session (firm but insightful tone). Focus on process discipline, emotional arcs, risk behavior — NOT trade-by-trade math.
2) Give a **Session Confidence Score** from 0-100 measuring how likely they traded THEIR PLAN vs impulses ("lucky but sloppy" should score LOW).

Return ONLY valid JSON:
{"executiveSummary":"<text under ~220 words>","confidenceScore":<integer 0-100>}`;

  const systemBase =
    "You return ONLY compact JSON with executiveSummary and confidenceScore. No markdown.";
  const systemContent =
    tradingGoal !== null
      ? `${systemBase}\n\n${goalLensSystemAppend(tradingGoal)}`
      : systemBase;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: systemContent,
        },
        { role: "user", content: prompt },
      ],
      max_tokens: 700,
      temperature: 0.45,
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0]?.message?.content?.trim() ?? "{}";
    let parsed: unknown;
    try {
      parsed = JSON.parse(extractJsonObject(raw));
    } catch {
      return NextResponse.json(
        { error: "Model returned invalid JSON." },
        { status: 502 },
      );
    }

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof (parsed as { executiveSummary?: unknown }).executiveSummary !==
        "string" ||
      typeof (parsed as { confidenceScore?: unknown }).confidenceScore !==
        "number"
    ) {
      return NextResponse.json(
        { error: "Invalid session analysis shape." },
        { status: 502 },
      );
    }

    const executiveSummary = (
      parsed as { executiveSummary: string }
    ).executiveSummary.trim();
    let confidenceScore = Math.round(
      (parsed as { confidenceScore: number }).confidenceScore,
    );
    confidenceScore = Math.min(100, Math.max(0, confidenceScore));

    return NextResponse.json({ executiveSummary, confidenceScore });
  } catch (e) {
    const message = e instanceof Error ? e.message : "OpenAI request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
