"use client";

import type { ConfidencePoint, DashboardStats } from "@/lib/trades-queries";
import { motion } from "framer-motion";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.06 },
  },
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const },
  },
};

type DashboardViewProps = {
  stats: DashboardStats;
};

function formatPct(n: number | null) {
  if (n === null) return "—";
  return `${n.toFixed(1)}%`;
}

function formatMoney(n: number) {
  const formatted = Math.abs(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (n > 0) return `+$${formatted}`;
  if (n < 0) return `-$${formatted}`;
  return `$${formatted}`;
}

function ConfidenceCurve({ series }: { series: ConfidencePoint[] }) {
  const w = 320;
  const h = 140;
  const pad = 12;
  const plotW = w - pad * 2;
  const plotH = h - pad * 2;

  if (series.length === 0) {
    return (
      <div className="confidence-empty text-muted">
        Bulk-import a session to chart confidence — P&amp;L lies faster than
        discipline.
      </div>
    );
  }

  const pts = series.map((p, i) => {
    const x =
      series.length === 1
        ? pad + plotW / 2
        : pad + (plotW * i) / (series.length - 1);
    const y = pad + plotH - (p.score / 100) * plotH;
    return { x, y, score: p.score };
  });

  const d = pts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(" ");

  const last = pts[pts.length - 1];

  return (
    <svg
      className="confidence-svg"
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label="Session confidence trend"
    >
      <defs>
        <linearGradient id="confidenceStroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0070F3" />
          <stop offset="100%" stopColor="#FFD700" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((tick) => {
        const y = pad + plotH - (tick / 100) * plotH;
        return (
          <line
            key={tick}
            x1={pad}
            x2={w - pad}
            y1={y}
            y2={y}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={1}
          />
        );
      })}
      <path
        d={d}
        fill="none"
        stroke="url(#confidenceStroke)"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {pts.map((p, i) => (
        <circle
          key={`${p.x}-${i}`}
          cx={p.x}
          cy={p.y}
          r={i === pts.length - 1 ? 5 : 3}
          fill={i === pts.length - 1 ? "#FFD700" : "#0070F3"}
          stroke="rgba(10,10,11,0.9)"
          strokeWidth={1}
        />
      ))}
      <text
        x={w - pad}
        y={pad + 10}
        textAnchor="end"
        className="confidence-svg-caption"
        fill="rgba(244,244,245,0.75)"
        fontSize="11"
      >
        Latest {Math.round(last.score)}
      </text>
    </svg>
  );
}

export function DashboardView({ stats }: DashboardViewProps) {
  const {
    winRatePct,
    totalPnl,
    tradeCount,
    psychologicalLeak,
    confidenceSeries,
    latestSessionConfidence,
  } = stats;

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="stack-lg"
    >
      <motion.div variants={item}>
        <h1 className="journal-topbar-title">State of the Union</h1>
        <p className="text-muted" style={{ marginTop: "0.35rem" }}>
          Live journal telemetry — stats refresh as you log trades.
        </p>
      </motion.div>

      {psychologicalLeak ? (
        <motion.section
          variants={item}
          className="psych-leak glass-panel"
          role="status"
        >
          <p className="psych-leak-title">Psychological leak detected</p>
          <p className="psych-leak-body">
            WARNING: You are in a Revenge Trading cycle. Step away from the
            terminal.
          </p>
          <p className="psych-leak-meta text-muted">
            Your last three trades are tagged &quot;Revenge&quot; — protect
            tomorrow&apos;s edge today.
          </p>
        </motion.section>
      ) : null}

      <motion.section variants={item} className="mindset-card glass-panel">
        <p className="mindset-label">Daily mindset</p>
        <p className="mindset-quote">
          Discipline is choosing what you want most over what you want now.
          Trade the session in front of you — not the narrative in your head.
        </p>
        <p className="mindset-meta">
          Focus: execution quality · Risk: defend the downside · Mood: steady,
          professional heat
        </p>
      </motion.section>

      <div className="dashboard-grid">
        <motion.article variants={item} className="stat-card glass-panel">
          <p className="stat-label">Win rate</p>
          <p
            className={`stat-value ${winRatePct !== null && winRatePct >= 50 ? "text-success" : "text-accent"}`}
          >
            {formatPct(winRatePct)}
          </p>
          <p className="stat-hint">Closed trades · wins ÷ total</p>
        </motion.article>
        <motion.article variants={item} className="stat-card glass-panel">
          <p className="stat-label">Total P&amp;L</p>
          <p
            className={`stat-value ${totalPnl >= 0 ? "text-success" : "text-danger"}`}
          >
            {tradeCount === 0 ? "—" : formatMoney(totalPnl)}
          </p>
          <p className="stat-hint">Sum of logged trades</p>
        </motion.article>
        <motion.article
          variants={item}
          className="stat-card glass-panel confidence-card"
        >
          <div className="confidence-card-head">
            <div>
              <p className="stat-label">Confidence curve</p>
              <p className="stat-value text-pro-gold">
                {latestSessionConfidence !== null
                  ? `${Math.round(latestSessionConfidence)}`
                  : "—"}
              </p>
              <p className="stat-hint">
                Session score (0–100) · bulk AI imports
              </p>
            </div>
          </div>
          <div className="confidence-chart-wrap">
            <ConfidenceCurve series={confidenceSeries} />
          </div>
        </motion.article>
      </div>
    </motion.div>
  );
}
