"use client";

import { Share2 } from "lucide-react";

type TradeViralityProps = {
  disciplineScore: number;
};

export function TradeViralityBlock({ disciplineScore }: TradeViralityProps) {
  const rounded = Math.round(disciplineScore);
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  const tweetText = `I just scored a ${rounded}% Discipline Rating on my trades today! 🧘 Check your trading mindset at ${appUrl}`;
  const tweetHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;

  return (
    <div className="trade-virality glass-panel">
      <div className="trade-score-badge" aria-hidden>
        <span className="trade-score-badge-label">Discipline</span>
        <span className="trade-score-badge-value">{rounded}</span>
        <span className="trade-score-badge-max">/ 100</span>
      </div>
      <p className="text-muted trade-virality-copy">
        Screenshot-ready badge · Share when your process—not luck—is doing the
        talking.
      </p>
      <a
        href={tweetHref}
        target="_blank"
        rel="noopener noreferrer"
        className="btn share-x-btn shimmer-btn"
      >
        <Share2 size={18} aria-hidden />
        Share my discipline on X
      </a>
    </div>
  );
}
