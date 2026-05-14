export type TradeSide = "long" | "short";

/** Row shape returned from Supabase `trades` */
export type TradeRecord = {
  id: string;
  user_id: string;
  symbol: string;
  side: string;
  pnl: number;
  emotion_tag: string | null;
  ai_commentary: string | null;
  confidence_score: number | null;
  session_id: string | null;
  created_at: string;
};
