import { fetchTradingGoalContext, goalLensSystemAppend } from "@/lib/ai-goal-context";
import { requireBearerUser } from "@/lib/api-auth";
import OpenAI from "openai";
import { NextResponse } from "next/server";

const SYSTEM_INSTRUCTION = `You are a world-class performance coach for hedge fund traders.
Respond ONLY with the psychological breakdown text requested by the user — no preamble.`;

export async function POST(request: Request) {
  const auth = await requireBearerUser(request);
  if (auth.response) return auth.response;

  const tradingGoal = await fetchTradingGoalContext(
    auth.accessToken,
    auth.user.id,
  );

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const trade =
    typeof body === "object" && body !== null && "trade" in body
      ? (body as { trade: unknown }).trade
      : body;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is not configured on the server." },
      { status: 503 },
    );
  }

  const openai = new OpenAI({ apiKey });

  const goalIntro =
    tradingGoal !== null
      ? `Based on your goal of ${tradingGoal}, here is my breakdown:\n\n`
      : "";

  const systemInstruction =
    tradingGoal !== null
      ? `${SYSTEM_INSTRUCTION}\n\n${goalLensSystemAppend(tradingGoal)}`
      : SYSTEM_INSTRUCTION;

  const userPrompt = `${goalIntro}You are a world-class performance coach for hedge fund traders. Analyze this trade ${JSON.stringify(trade)}. Don't talk about math; talk about the trader's MINDSET. Use a tone that is 'Firm but Insightful'. Keep it under 100 words.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: userPrompt },
      ],
      max_tokens: 220,
      temperature: 0.7,
    });

    const breakdown =
      completion.choices[0]?.message?.content?.trim() ??
      "No commentary returned — try again.";

    return NextResponse.json({ breakdown });
  } catch (e) {
    const message = e instanceof Error ? e.message : "OpenAI request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
