"use client";

import { NorthStarModal } from "@/components/north-star-modal";
import { ProPaywallModal } from "@/components/pro-paywall-modal";
import { useSupabase } from "@/components/supabase-provider";
import { buildTwoRowCsvPreview, parseCsv } from "@/lib/csv";
import type { EmotionChoice } from "@/lib/emotion";
import { EMOTION_OPTIONS } from "@/lib/emotion";
import type { ColumnMapping } from "@/types/column-mapping";
import { FREE_TRADE_LIMIT, countUserTrades, isUsageBlocked } from "@/lib/usage";
import type { UserProfileRow } from "@/types/user-profile";
import { hasTradingGoalSet } from "@/types/user-profile";
import { normalizeSide, parseMoneyNumber } from "@/lib/trade-parse";
import { AnimatePresence, motion } from "framer-motion";
import { FileUp, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

type TradeForm = {
  symbol: string;
  side: "long" | "short";
  pnl: string;
};

const initialForm: TradeForm = {
  symbol: "",
  side: "long",
  pnl: "",
};

type MappedTrade = {
  symbol: string;
  side: "long" | "short";
  pnl: number;
};

export default function AddTradePage() {
  const { supabase } = useSupabase();
  const router = useRouter();

  const [form, setForm] = useState(initialForm);
  const [emotion, setEmotion] = useState<EmotionChoice | null>(null);
  const [bulkSessionEmotion, setBulkSessionEmotion] =
    useState<EmotionChoice | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [parsedRows, setParsedRows] = useState<string[][] | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [mappingLoading, setMappingLoading] = useState(false);
  const [mappingFingerprint, setMappingFingerprint] = useState<string | null>(
    null,
  );
  const [mappingSession, setMappingSession] = useState<{
    fingerprint: string;
    mapping: ColumnMapping;
  } | null>(null);

  const [selectedRowIndex, setSelectedRowIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);

  const [tradeCount, setTradeCount] = useState(0);
  const [usageHydrated, setUsageHydrated] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [northStarOpen, setNorthStarOpen] = useState(false);
  const [profile, setProfile] = useState<UserProfileRow | null>(null);

  const refreshUsage = useCallback(async () => {
    const n = await countUserTrades(supabase);
    setTradeCount(n);
    setUsageHydrated(true);
  }, [supabase]);

  useEffect(() => {
    let cancelled = false;
    countUserTrades(supabase).then((n) => {
      if (cancelled) return;
      setTradeCount(n);
      setUsageHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user || cancelled) return;
      supabase
        .from("user_profiles")
        .select(
          "user_id, trading_goal, experience_level, skipped_north_star, updated_at",
        )
        .eq("user_id", user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (!cancelled) setProfile((data as UserProfileRow | null) ?? null);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const gateBlocked = isUsageBlocked(tradeCount);

  async function ensureTradingGoal(): Promise<boolean> {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("Sign in to save trades.");
      return false;
    }

    const { data } = await supabase
      .from("user_profiles")
      .select(
        "user_id, trading_goal, experience_level, skipped_north_star, updated_at",
      )
      .eq("user_id", user.id)
      .maybeSingle();

    const p = (data as UserProfileRow | null) ?? null;
    setProfile(p);

    if (hasTradingGoalSet(p)) return true;

    setError(
      "Set your North Star trading goal before saving — your coach needs that context.",
    );
    setNorthStarOpen(true);
    return false;
  }

  const assertCanAddTrades = useCallback(
    async (nextAdds: number) => {
      const live = await countUserTrades(supabase);
      setTradeCount(live);

      if (live >= FREE_TRADE_LIMIT) {
        setPaywallOpen(true);
        return false;
      }

      if (live + nextAdds > FREE_TRADE_LIMIT) {
        setError(
          `Free tier is ${FREE_TRADE_LIMIT} trades total (${live} logged). This adds ${nextAdds}. Upgrade to continue.`,
        );
        setPaywallOpen(true);
        return false;
      }

      return true;
    },
    [supabase],
  );

  const headers = parsedRows?.[0] ?? null;
  const dataRows = useMemo(() => {
    if (!parsedRows || parsedRows.length < 2) return [];
    return parsedRows.slice(1);
  }, [parsedRows]);

  const previewRows = useMemo(() => {
    if (!headers || !mapping || dataRows.length === 0) return [];
    const symIdx = headers.indexOf(mapping.symbol);
    const pnlIdx = headers.indexOf(mapping.pnl);
    const sideIdx =
      mapping.side && mapping.side.length > 0
        ? headers.indexOf(mapping.side)
        : -1;

    if (symIdx < 0 || pnlIdx < 0) return [];

    return dataRows.map((row, i) => ({
      i,
      symbol: row[symIdx] ?? "",
      pnl: row[pnlIdx] ?? "",
      side:
        sideIdx >= 0 ? normalizeSide(row[sideIdx]).toUpperCase() : "LONG",
    }));
  }, [headers, mapping, dataRows]);

  const buildMappedTrades = useCallback((): MappedTrade[] => {
    if (!headers || !mapping) return [];
    const symIdx = headers.indexOf(mapping.symbol);
    const pnlIdx = headers.indexOf(mapping.pnl);
    const sideIdx =
      mapping.side && mapping.side.length > 0
        ? headers.indexOf(mapping.side)
        : -1;
    if (symIdx < 0 || pnlIdx < 0) return [];

    const out: MappedTrade[] = [];
    for (const row of dataRows) {
      const sym = (row[symIdx] ?? "").trim().toUpperCase();
      const pnlNum = parseMoneyNumber(row[pnlIdx] ?? "");
      const side =
        sideIdx >= 0 ? normalizeSide(row[sideIdx]) : ("long" as const);
      if (!sym || !Number.isFinite(pnlNum)) continue;
      out.push({ symbol: sym, side, pnl: pnlNum });
    }
    return out;
  }, [headers, mapping, dataRows]);

  const bulkValidCount = buildMappedTrades().length;

  const applyRowToForm = useCallback(
    (dataIndex: number) => {
      if (!headers || !mapping || !dataRows[dataIndex]) return;

      const symIdx = headers.indexOf(mapping.symbol);
      const pnlIdx = headers.indexOf(mapping.pnl);
      const sideIdx =
        mapping.side && mapping.side.length > 0
          ? headers.indexOf(mapping.side)
          : -1;

      if (symIdx < 0 || pnlIdx < 0) return;

      const row = dataRows[dataIndex];
      const sym = (row[symIdx] ?? "").trim().toUpperCase();
      const pnlRaw = row[pnlIdx] ?? "";
      const pnlNum = parseMoneyNumber(pnlRaw);
      const side =
        sideIdx >= 0 ? normalizeSide(row[sideIdx]) : ("long" as const);

      setForm({
        symbol: sym,
        side,
        pnl: Number.isFinite(pnlNum) ? String(pnlNum) : "",
      });
    },
    [headers, mapping, dataRows],
  );

  const runColumnMapping = useCallback(
    async (rows: string[][]) => {
      const fingerprint = rows[0]?.map((c) => String(c)).join("|") ?? "";

      setError(null);
      setMappingLoading(true);
      setMapping(null);
      setMappingFingerprint(null);

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          setError("Sign in to import CSV.");
          return;
        }

        if (mappingSession && mappingSession.fingerprint === fingerprint) {
          setMapping(mappingSession.mapping);
          setMappingFingerprint(fingerprint);
          setSelectedRowIndex(0);
          queueMicrotask(() => applyRowToForm(0));
          return;
        }

        const csvPreview = buildTwoRowCsvPreview(rows);
        const res = await fetch("/api/map-columns", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ csvPreview }),
        });

        const body = (await res.json()) as {
          mapping?: ColumnMapping;
          error?: string;
        };

        if (!res.ok || !body.mapping) {
          setError(body.error ?? "Could not map CSV columns.");
          return;
        }

        const symOk = rows[0].includes(body.mapping.symbol);
        const pnlOk = rows[0].includes(body.mapping.pnl);
        const sideOk =
          !body.mapping.side ||
          body.mapping.side.length === 0 ||
          rows[0].includes(body.mapping.side);

        if (!symOk || !pnlOk || !sideOk) {
          setError(
            "AI mapping did not match headers — try a cleaner export or another file.",
          );
          return;
        }

        setMappingSession({ fingerprint, mapping: body.mapping });
        setMapping(body.mapping);
        setMappingFingerprint(fingerprint);
        setSelectedRowIndex(0);
        queueMicrotask(() => applyRowToForm(0));
      } finally {
        setMappingLoading(false);
      }
    },
    [applyRowToForm, mappingSession, supabase],
  );

  const ingestCsvText = useCallback(
    (text: string) => {
      const rows = parseCsv(text);
      if (rows.length < 2) {
        setError("CSV needs a header row plus at least one trade row.");
        setParsedRows(null);
        setMapping(null);
        setMappingFingerprint(null);
        return;
      }

      setParsedRows(rows);
      void runColumnMapping(rows);
    },
    [runColumnMapping],
  );

  const onDrop = useCallback(
    (file: File | null) => {
      if (!file || !file.name.toLowerCase().endsWith(".csv")) {
        setError("Please upload a .csv file.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const full = typeof reader.result === "string" ? reader.result : "";
        ingestCsvText(full.slice(0, 512 * 1024));
      };
      reader.readAsText(file.slice(0, 512 * 1024));
    },
    [ingestCsvText],
  );

  const handleRowSelect = (idx: number) => {
    setSelectedRowIndex(idx);
    applyRowToForm(idx);
  };

  async function saveTradeAndCoach() {
    setError(null);

    if (!(await ensureTradingGoal())) return;

    if (!(await assertCanAddTrades(1))) return;

    if (!emotion) {
      setError('Pick how you felt — "How did you FEEL?" is required.');
      return;
    }

    const symbol = form.symbol.trim();
    if (!symbol) {
      setError("Symbol is required.");
      return;
    }

    const pnlNum = parseMoneyNumber(form.pnl);
    if (!Number.isFinite(pnlNum)) {
      setError("Enter a valid P&L number.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setError("Your session expired — sign in again.");
        return;
      }

      const insertPayload = {
        user_id: session.user.id,
        symbol,
        side: form.side,
        pnl: pnlNum,
        emotion_tag: emotion,
        ai_commentary: null as string | null,
        confidence_score: null as number | null,
        session_id: null as string | null,
      };

      const { data: inserted, error: insertError } = await supabase
        .from("trades")
        .insert(insertPayload)
        .select("id")
        .single();

      if (insertError || !inserted?.id) {
        setError(insertError?.message ?? "Could not save trade.");
        return;
      }

      const tradeId = inserted.id as string;

      const analyzeRes = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          trade: {
            symbol,
            side: form.side,
            pnl: pnlNum,
            emotion,
          },
        }),
      });

      const analyzed = (await analyzeRes.json()) as {
        breakdown?: string;
        error?: string;
      };

      if (analyzeRes.ok && analyzed.breakdown) {
        await supabase
          .from("trades")
          .update({ ai_commentary: analyzed.breakdown })
          .eq("id", tradeId);
      }

      await refreshUsage();
      router.push(`/trades/${tradeId}`);
      router.refresh();
    } catch {
      setError("Something went wrong while saving.");
    } finally {
      setSaving(false);
    }
  }

  async function bulkSaveAll() {
    setError(null);

    if (!(await ensureTradingGoal())) return;

    const trades = buildMappedTrades();
    if (trades.length === 0) {
      setError("No valid mapped rows to import (need symbol + numeric P&L).");
      return;
    }

    if (!bulkSessionEmotion) {
      setError('Choose a session emotion — how did this morning / session FEEL?');
      return;
    }

    if (!(await assertCanAddTrades(trades.length))) return;

    setBulkSaving(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setError("Your session expired — sign in again.");
        return;
      }

      const sessionId = crypto.randomUUID();

      const insertPayload = trades.map((t) => ({
        user_id: session.user.id,
        session_id: sessionId,
        symbol: t.symbol,
        side: t.side,
        pnl: t.pnl,
        emotion_tag: bulkSessionEmotion,
        ai_commentary: null as string | null,
        confidence_score: null as number | null,
      }));

      const { error: insertError } = await supabase.from("trades").insert(insertPayload);

      if (insertError) {
        setError(insertError.message ?? "Bulk insert failed.");
        return;
      }

      const sessionRes = await fetch("/api/analyze-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          trades: trades.map((t) => ({
            symbol: t.symbol,
            side: t.side,
            pnl: t.pnl,
          })),
          sessionEmotion: bulkSessionEmotion,
        }),
      });

      const sessionBody = (await sessionRes.json()) as {
        executiveSummary?: string;
        confidenceScore?: number;
        error?: string;
      };

      if (sessionRes.ok && sessionBody.executiveSummary) {
        await supabase
          .from("trades")
          .update({
            ai_commentary: sessionBody.executiveSummary,
            confidence_score: Math.round(
              Math.min(
                100,
                Math.max(0, Number(sessionBody.confidenceScore ?? 0)),
              ),
            ),
          })
          .eq("session_id", sessionId);
      } else if (!sessionRes.ok) {
        setError(sessionBody.error ?? "Session AI analysis failed — trades saved.");
      }

      await refreshUsage();
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Bulk save failed unexpectedly.");
    } finally {
      setBulkSaving(false);
    }
  }

  const emotionTiles = (opts: {
    value: EmotionChoice | null;
    onPick: (e: EmotionChoice) => void;
  }) => (
    <div className="emotion-grid">
      {EMOTION_OPTIONS.map((opt) => {
        const active = opts.value === opt;
        const labels: Record<EmotionChoice, { emoji: string; blurb: string }> = {
          Discipline: { emoji: "🧘", blurb: "Discipline" },
          Greed: { emoji: "🤑", blurb: "Greed" },
          Fear: { emoji: "😱", blurb: "Fear" },
          Revenge: { emoji: "😤", blurb: "Revenge" },
        };
        return (
          <button
            key={opt}
            type="button"
            className={`emotion-tile${active ? " emotion-tile--active" : ""}`}
            onClick={() => opts.onPick(opt)}
          >
            <span className="emotion-tile-emoji" aria-hidden>
              {labels[opt].emoji}
            </span>
            <span className="emotion-tile-label">{labels[opt].blurb}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="stack-lg">
      <NorthStarModal
        open={northStarOpen}
        allowSkip={false}
        onClose={() => setNorthStarOpen(false)}
        onSaved={(p) => {
          setProfile(p);
          setNorthStarOpen(false);
          setError(null);
        }}
      />
      <ProPaywallModal open={paywallOpen} onClose={() => setPaywallOpen(false)} />

      <div
        className={`usage-banner glass-panel${gateBlocked ? " usage-banner--locked" : ""}`}
      >
        <div>
          <p className="usage-banner-title">Free tier usage</p>
          <p className="usage-banner-meta text-muted">
            {usageHydrated ? (
              <>
                {tradeCount} / {FREE_TRADE_LIMIT} trades logged
                {gateBlocked
                  ? " · Upgrade to keep journaling without friction."
                  : ""}
              </>
            ) : (
              "Checking your workspace…"
            )}
          </p>
          {profile?.trading_goal ? (
            <p className="usage-banner-goal text-pro-gold">
              North Star · {profile.trading_goal}
            </p>
          ) : null}
        </div>
        {gateBlocked ? (
          <button
            type="button"
            className="btn btn-pro-upgrade shimmer-btn"
            onClick={() => setPaywallOpen(true)}
          >
            Upgrade to Pro
          </button>
        ) : null}
      </div>

      <div>
        <h1 className="journal-topbar-title">Add trade</h1>
        <p className="text-muted" style={{ marginTop: "0.35rem" }}>
          Manual logs stay surgical · CSV bulk sessions ship whole days in two
          clicks.
        </p>
      </div>

      <div className="add-trade-grid">
        <section className="add-panel glass-panel">
          <h2 className="add-panel-title">Quick log</h2>
          <p className="add-panel-desc">
            Tag the feeling first. Numbers without emotion are just noise.
          </p>

          <div className="stack" style={{ gap: "1rem" }}>
            <div>
              <span className="field-label">How did you FEEL?</span>
              <p
                className="text-muted"
                style={{ fontSize: "0.8125rem", marginBottom: "0.65rem" }}
              >
                Required — pick the closest honest state.
              </p>
              {emotionTiles({ value: emotion, onPick: setEmotion })}
            </div>

            <div>
              <label className="field-label" htmlFor="symbol">
                Symbol
              </label>
              <input
                id="symbol"
                className="field-input"
                placeholder="ES, NQ, AAPL…"
                value={form.symbol}
                onChange={(e) =>
                  setForm((f) => ({ ...f, symbol: e.target.value.toUpperCase() }))
                }
              />
            </div>
            <div>
              <span className="field-label">Side</span>
              <div
                style={{ display: "flex", gap: "0.5rem", marginTop: "0.35rem" }}
              >
                {(["long", "short"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`btn ${form.side === s ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => setForm((f) => ({ ...f, side: s }))}
                  >
                    {s === "long" ? "Long" : "Short"}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="pnl">
                P&amp;L ($)
              </label>
              <input
                id="pnl"
                className="field-input"
                inputMode="decimal"
                placeholder="e.g. 420 or -180"
                value={form.pnl}
                onChange={(e) =>
                  setForm((f) => ({ ...f, pnl: e.target.value }))
                }
              />
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: "100%", marginTop: "0.25rem" }}
              onClick={() => {
                if (gateBlocked) {
                  setPaywallOpen(true);
                  return;
                }
                void saveTradeAndCoach();
              }}
              disabled={
                saving || !usageHydrated || gateBlocked || bulkSaving
              }
            >
              {saving ? "Saving & coaching…" : "Save trade & reveal mindset"}
            </button>
          </div>
        </section>

        <section className="add-panel glass-panel">
          <h2 className="add-panel-title">Universal importer</h2>
          <p className="add-panel-desc">
            Drop any broker CSV — GPT maps columns. Bulk-save applies one session
            emotion across the entire batch + one AI executive pass.
          </p>

          <div
            className={`dropzone${dragActive ? " dropzone--active" : ""}`}
            onDragEnter={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0] ?? null;
              onDrop(file);
            }}
          >
            <FileUp className="dropzone-icon" size={36} aria-hidden />
            <p style={{ fontWeight: 700 }}>Drop CSV here</p>
            <p
              className="text-muted"
              style={{ fontSize: "0.875rem", marginTop: "0.35rem" }}
            >
              First two rows power mapping · preview fills below.
            </p>
            <label style={{ marginTop: "1rem", display: "inline-block" }}>
              <span className="btn btn-ghost">Browse files</span>
              <input
                type="file"
                accept=".csv,text/csv"
                hidden
                onChange={(e) => onDrop(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <AnimatePresence mode="wait">
            {mappingLoading ? (
              <motion.div
                key="mapping-loading"
                className="mapping-magic glass-panel"
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <Loader2
                  className="mapping-magic-icon spin"
                  size={22}
                  aria-hidden
                />
                <div>
                  <p className="mapping-magic-title">Mapping columns…</p>
                  <p className="text-muted mapping-magic-copy">
                    GPT-4o is aligning headers to symbol, P&amp;L, and side — no
                    regex, no broker drama.
                  </p>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {mappingFingerprint && mapping && !mappingLoading ? (
            <motion.div
              className="mapping-chip-row"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <span className="mapping-chip">
                Symbol → <strong>{mapping.symbol}</strong>
              </span>
              <span className="mapping-chip">
                P&amp;L → <strong>{mapping.pnl}</strong>
              </span>
              <span className="mapping-chip">
                Side →{" "}
                <strong>
                  {mapping.side && mapping.side.length > 0 ? mapping.side : "—"}
                </strong>
              </span>
            </motion.div>
          ) : null}

          <AnimatePresence>
            {previewRows.length > 0 && mapping && !mappingLoading ? (
              <motion.div
                key="preview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="field-label" style={{ marginTop: "1.25rem" }}>
                  Mapped preview
                </p>
                <p
                  className="text-muted"
                  style={{ fontSize: "0.8125rem", marginBottom: "0.5rem" }}
                >
                  Tap a row to load it into the manual form — or bulk-save the
                  entire grid with one session sentiment.
                </p>
                <div className="csv-preview-scroll">
                  <table className="csv-preview-table">
                    <thead>
                      <tr>
                        <th>Symbol</th>
                        <th>Side</th>
                        <th>P&amp;L</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((r) => (
                        <tr
                          key={r.i}
                          className={
                            selectedRowIndex === r.i
                              ? "csv-preview-row csv-preview-row--active"
                              : "csv-preview-row"
                          }
                          onClick={() => handleRowSelect(r.i)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleRowSelect(r.i);
                            }
                          }}
                          tabIndex={0}
                          role="button"
                        >
                          <td>{r.symbol}</td>
                          <td>{r.side}</td>
                          <td>{r.pnl}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="bulk-session-block">
                  <span className="field-label">Session emotion (bulk)</span>
                  <p
                    className="text-muted"
                    style={{ fontSize: "0.8125rem", marginBottom: "0.65rem" }}
                  >
                    One honest label for the whole import — e.g. “FOMO all
                    morning”.
                  </p>
                  {emotionTiles({
                    value: bulkSessionEmotion,
                    onPick: setBulkSessionEmotion,
                  })}
                  <button
                    type="button"
                    className="btn btn-primary bulk-save-all-btn"
                    onClick={() => {
                      if (gateBlocked) {
                        setPaywallOpen(true);
                        return;
                      }
                      void bulkSaveAll();
                    }}
                    disabled={
                      bulkSaving ||
                      saving ||
                      !usageHydrated ||
                      gateBlocked ||
                      bulkValidCount === 0
                    }
                  >
                    {bulkSaving
                      ? "Importing session…"
                      : `Bulk save all (${bulkValidCount})`}
                  </button>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </section>
      </div>

      {error ? (
        <p className="text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
