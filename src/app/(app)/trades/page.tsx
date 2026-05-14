import { normalizeEmotionTag } from "@/lib/emotion";
import { fetchTradesForUser } from "@/lib/trades-queries";
import type { TradeRecord } from "@/types/trade";
import Link from "next/link";

function mindsetBadge(emotion: string | null) {
  const e = normalizeEmotionTag(emotion);
  if (e === "revenge" || e === "fear") {
    return <span className="badge badge-caution">Mindset · Heat</span>;
  }
  if (e === "greed") {
    return <span className="badge badge-neutral">Mindset · Pull</span>;
  }
  return <span className="badge badge-bullish">Mindset · Composed</span>;
}

export default async function TradesPage() {
  let trades: TradeRecord[] = [];
  let error: string | null = null;

  try {
    trades = await fetchTradesForUser();
  } catch (e) {
    error = e instanceof Error ? e.message : "Could not load trades.";
  }

  return (
    <div className="stack-lg">
      <div>
        <h1 className="journal-topbar-title">Recent trades</h1>
        <p className="text-muted" style={{ marginTop: "0.35rem" }}>
          Tap a trade to read your mindset breakdown — psychology first, numbers
          second.
        </p>
      </div>

      {error ? (
        <p className="text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {!error && trades.length === 0 ? (
        <div className="glass-panel" style={{ padding: "1.5rem" }}>
          <p style={{ fontWeight: 700 }}>No trades yet</p>
          <p className="text-muted" style={{ marginTop: "0.35rem" }}>
            Import a CSV or log manually — your coach is waiting on the other
            side.
          </p>
          <Link
            href="/add-trade"
            className="btn btn-primary"
            style={{ marginTop: "1rem", display: "inline-flex" }}
          >
            Add your first trade
          </Link>
        </div>
      ) : null}

      <div className="trades-list">
        {trades.map((t) => (
          <Link key={t.id} href={`/trades/${t.id}`} className="trade-row-link">
            <article className="trade-row glass-panel">
              <div>
                <div className="trade-symbol">
                  {t.symbol}{" "}
                  <span className="text-muted" style={{ fontWeight: 600 }}>
                    · {t.side.toUpperCase()}
                  </span>
                </div>
                <div className="trade-meta">
                  {new Date(t.created_at).toLocaleString()} · Emotion:{" "}
                  {t.emotion_tag ?? "—"}
                </div>
              </div>
              <div
                className={`trade-pnl ${Number(t.pnl) >= 0 ? "text-success" : "text-danger"}`}
              >
                {Number(t.pnl) >= 0 ? "+" : ""}
                {Number(t.pnl).toLocaleString(undefined, {
                  style: "currency",
                  currency: "USD",
                })}
              </div>
              <div className="trade-badges">{mindsetBadge(t.emotion_tag)}</div>
            </article>
          </Link>
        ))}
      </div>
    </div>
  );
}
