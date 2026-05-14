import { createSupabaseWithJwt } from "@/lib/supabase/jwt-client";

export async function fetchTradingGoalContext(
  accessToken: string,
  userId: string,
): Promise<string | null> {
  const supabase = createSupabaseWithJwt(accessToken);
  const { data, error } = await supabase
    .from("user_profiles")
    .select("trading_goal")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data?.trading_goal?.trim()) return null;
  return data.trading_goal.trim();
}

export function goalLensSystemAppend(goal: string): string {
  return `The trader's primary goal is: "${goal}". Frame your coaching through this lens—tie insights to how their choices help or hurt progress toward this goal. When natural, open with a brief clause that acknowledges their goal.`;
}
