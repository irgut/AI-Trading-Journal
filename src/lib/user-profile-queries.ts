import { createClient } from "@/lib/supabase/server";
import type { UserProfileRow } from "@/types/user-profile";

export async function fetchUserProfile(): Promise<UserProfileRow | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("user_profiles")
    .select("user_id, trading_goal, experience_level, skipped_north_star, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as UserProfileRow | null) ?? null;
}
