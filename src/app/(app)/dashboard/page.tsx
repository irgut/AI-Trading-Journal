import { DashboardClient } from "@/app/(app)/dashboard/dashboard-client";
import { fetchDashboardStats } from "@/lib/trades-queries";
import { fetchUserProfile } from "@/lib/user-profile-queries";
import { shouldPromptNorthStar } from "@/types/user-profile";

export default async function DashboardPage() {
  let stats;
  try {
    stats = await fetchDashboardStats();
  } catch {
    stats = {
      winRatePct: null,
      totalPnl: 0,
      tradeCount: 0,
      psychologicalLeak: false,
      confidenceSeries: [],
      latestSessionConfidence: null,
    };
  }

  let profile = null;
  try {
    profile = await fetchUserProfile();
  } catch {
    profile = null;
  }

  const promptNorthStar = shouldPromptNorthStar(profile);
  const clientKey = profile
    ? `${profile.user_id}-${profile.trading_goal ?? ""}-${profile.skipped_north_star}`
    : "no-profile";

  return (
    <DashboardClient
      key={clientKey}
      stats={stats}
      promptNorthStar={promptNorthStar}
    />
  );
}
