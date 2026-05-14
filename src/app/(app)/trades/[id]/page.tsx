import { TradeViralityBlock } from "@/components/trade-virality-block";
import { normalizeEmotionTag } from "@/lib/emotion";
import { fetchTradeById } from "@/lib/trades-queries";
import type { TradeRecord } from "@/types/trade";
import Link from "next/link";
import { notFound } from "next/navigation";

function emotionLabel(emotion: string | null) {
  const e = normalizeEmotionTag(emotion);
  if (!e) return "Not tagged";
  return e.charAt(0).toUpperCase() + e.slice(1);
}

export default async function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let trade: TradeRecord | null = null;
  try {
    trade = await fetchTradeById(id);
  } catch {
    notFound();
  }

  if (!trade) notFound();

  const pnl = Number(trade.pnl);

  return (
    <div className="stack-lg trade-detail-page">
      <div className="trade-detail-header">
        <Link href="/trades" className="text-muted trade-detail-back">
          ← All trades
        </Link>
        <div className="trade-detail-heading">
          <div>
            <h1 className="journal-topbar-title trade-detail-title">
              {trade.symbol}{" "}
              <span className="text-muted">· {trade.side.toUpperCase()}</span>
            </h1>
            <p className="text-muted" style={{ marginTop: "0.35rem" }}>
              {new Date(trade.created_at).toLocaleString()}
            </p>
          </div>
          <div
            className={`trade-detail-pnl ${pnl >= 0 ? "text-success" : "text-danger"}`}
          >
            {pnl >= 0 ? "+" : ""}
            {pnl.toLocaleString(undefined, {
              style: "currency",
              currency: "USD",
            })}
          </div>
        </div>
      </div>

      <div className="trade-detail-grid">
        {trade.confidence_score != null ? (
          <TradeViralityBlock
            disciplineScore={Number(trade.confidence_score)}
          />
        ) : null}

        <section className="trade-detail-hero glass-panel glass-panel--accent">
          <p className="mindset-label">
            {trade.session_id ? "Session executive summary" : "Mindset breakdown"}
          </p>
          {trade.ai_commentary ? (
            <p className="trade-detail-coach">{trade.ai_commentary}</p>
          ) : (
            <p className="text-muted">
              Your coach note hasn&apos;t landed yet. Refresh in a moment — if it
              persists, run analysis again from{" "}
              <Link href="/add-trade" className="text-accent">
                Add trade
              </Link>
              .
            </p>
          )}
        </section>

        <aside className="trade-detail-aside glass-panel">
          <h2 className="trade-detail-aside-title text-display">
            Session snapshot
          </h2>
          <dl className="trade-detail-dl">
            <div>
              <dt>Emotion tag</dt>
              <dd>{emotionLabel(trade.emotion_tag)}</dd>
            </div>
            <div>
              <dt>Symbol</dt>
              <dd>{trade.symbol}</dd>
            </div>
            <div>
              <dt>Side</dt>
              <dd>{trade.side}</dd>
            </div>
            <div>
              <dt>P&amp;L</dt>
              <dd className={pnl >= 0 ? "text-success" : "text-danger"}>
                {pnl.toLocaleString(undefined, {
                  style: "currency",
                  currency: "USD",
                })}
              </dd>
            </div>
            <div>
              <dt>Confidence score</dt>
              <dd className="text-pro-gold">
                {trade.confidence_score != null
                  ? `${Math.round(Number(trade.confidence_score))} / 100`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Session</dt>
              <dd className="text-muted">
                {trade.session_id ? "Bulk import batch" : "Single log"}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
