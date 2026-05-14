import { createClient } from "@/lib/supabase/server";
import { isRevengeStreak } from "@/lib/emotion";
import type { TradeRecord } from "@/types/trade";

export type ConfidencePoint = {
  sessionId: string;
  score: number;
  at: string;
};

function deriveSessionConfidenceSeries(
  rows: {
    session_id: string | null;
    confidence_score: number | null;
    created_at: string;
  }[],
): ConfidencePoint[] {
  const agg = new Map<string, { score: number; sessionStart: string }>();

  for (const r of rows) {
    if (!r.session_id || r.confidence_score === null) continue;
    const score = Number(r.confidence_score);
    if (!Number.isFinite(score)) continue;
    const sid = r.session_id;
    const cur = agg.get(sid);
    if (!cur) {
      agg.set(sid, { score, sessionStart: r.created_at });
    } else {
      if (r.created_at < cur.sessionStart) cur.sessionStart = r.created_at;
      cur.score = score;
    }
  }

  return [...agg.entries()]
    .map(([sessionId, v]) => ({
      sessionId,
      score: v.score,
      at: v.sessionStart,
    }))
    .sort((a, b) => a.at.localeCompare(b.at));
}

export async function fetchTradesForUser(): Promise<TradeRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trades")
    .select(
      "id, user_id, symbol, side, pnl, emotion_tag, ai_commentary, confidence_score, session_id, created_at",
    )
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as TradeRecord[];
}

export async function fetchTradeById(id: string): Promise<TradeRecord | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trades")
    .select(
      "id, user_id, symbol, side, pnl, emotion_tag, ai_commentary, confidence_score, session_id, created_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as TradeRecord | null) ?? null;
}

export type DashboardStats = {
  winRatePct: number | null;
  totalPnl: number;
  tradeCount: number;
  psychologicalLeak: boolean;
  confidenceSeries: ConfidencePoint[];
  latestSessionConfidence: number | null;
};

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trades")
    .select(
      "pnl, emotion_tag, created_at, session_id, confidence_score",
    )
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const rows = data ?? [];
  const tradeCount = rows.length;

  const confidenceSeries = deriveSessionConfidenceSeries(
    rows.map((r) => ({
      session_id: r.session_id as string | null,
      confidence_score: r.confidence_score as number | null,
      created_at: r.created_at as string,
    })),
  );

  const latestSessionConfidence =
    confidenceSeries.length > 0
      ? confidenceSeries[confidenceSeries.length - 1].score
      : null;

  if (tradeCount === 0) {
    return {
      winRatePct: null,
      totalPnl: 0,
      tradeCount: 0,
      psychologicalLeak: false,
      confidenceSeries: [],
      latestSessionConfidence: null,
    };
  }

  let wins = 0;
  let totalPnl = 0;
  for (const r of rows) {
    const p = Number(r.pnl);
    totalPnl += Number.isFinite(p) ? p : 0;
    if (Number.isFinite(p) && p > 0) wins++;
  }

  const winRatePct = (wins / tradeCount) * 100;
  const psychologicalLeak = isRevengeStreak(
    rows.map((r) => ({ emotion_tag: r.emotion_tag as string | null })).slice(
      0,
      3,
    ),
  );

  return {
    winRatePct,
    totalPnl,
    tradeCount,
    psychologicalLeak,
    confidenceSeries,
    latestSessionConfidence,
  };
}
