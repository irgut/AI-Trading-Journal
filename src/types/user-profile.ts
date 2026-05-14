export type UserProfileRow = {
  user_id: string;
  trading_goal: string | null;
  experience_level: string | null;
  skipped_north_star: boolean;
  updated_at: string;
};

export const TRADING_GOALS = [
  "Consistency",
  "Quit 9-5",
  "Scale Capital",
  "Stop Blowing Accounts",
] as const;

export type TradingGoalId = (typeof TRADING_GOALS)[number];

export const EXPERIENCE_LEVELS = [
  "Under 6 months",
  "6 months – 2 years",
  "2+ years serious",
] as const;

export type ExperienceLevelId = (typeof EXPERIENCE_LEVELS)[number];

export function shouldPromptNorthStar(profile: UserProfileRow | null): boolean {
  if (!profile) return true;
  const hasGoal = Boolean(profile.trading_goal?.trim());
  if (hasGoal) return false;
  return !profile.skipped_north_star;
}

export function hasTradingGoalSet(profile: UserProfileRow | null): boolean {
  return Boolean(profile?.trading_goal?.trim());
}
