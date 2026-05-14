"use client";

import { DashboardView } from "@/components/dashboard-view";
import { NorthStarModal } from "@/components/north-star-modal";
import type { DashboardStats } from "@/lib/trades-queries";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

type DashboardClientProps = {
  stats: DashboardStats;
  promptNorthStar: boolean;
};

export function DashboardClient({ stats, promptNorthStar }: DashboardClientProps) {
  const router = useRouter();
  const [northOpen, setNorthOpen] = useState(promptNorthStar);

  const handleProfileSaved = useCallback(() => {
    setNorthOpen(false);
    router.refresh();
  }, [router]);

  return (
    <>
      <NorthStarModal
        open={northOpen}
        onClose={() => setNorthOpen(false)}
        allowSkip
        onSaved={handleProfileSaved}
      />
      <DashboardView stats={stats} />
    </>
  );
}
