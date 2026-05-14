import type { SupabaseClient } from "@supabase/supabase-js";

/** Free tier cap — fake-door wall validates upgrade intent */
export const FREE_TRADE_LIMIT = 10;

export async function countUserTrades(
  supabase: SupabaseClient,
): Promise<number> {
  const { count, error } = await supabase
    .from("trades")
    .select("id", { count: "exact", head: true });

  if (error) throw new Error(error.message);
  return count ?? 0;
}

export function isUsageBlocked(tradeCount: number): boolean {
  return tradeCount >= FREE_TRADE_LIMIT;
}
