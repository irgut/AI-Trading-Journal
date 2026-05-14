"use client";

import { useSupabase } from "@/components/supabase-provider";
import { FREE_TRADE_LIMIT } from "@/lib/usage";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type ProPaywallModalProps = {
  open: boolean;
  onClose: () => void;
};

export function ProPaywallModal({ open, onClose }: ProPaywallModalProps) {
  const { supabase } = useSupabase();
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setJoined(false);
      setError(null);
      const em = data.session?.user?.email;
      if (em) setEmail(em);
    });
    return () => {
      cancelled = true;
    };
  }, [open, supabase]);

  const handleClose = useCallback(() => {
    setJoined(false);
    setError(null);
    onClose();
  }, [onClose]);

  const handleJoinWaitlist = useCallback(async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Enter a valid email.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) return;

      const uid = session.user.id;

      const { error: waitErr } = await supabase.from("waitlist_entries").insert({
        user_id: uid,
        email: trimmed,
      });

      if (waitErr) {
        setError(waitErr.message ?? "Could not join waitlist.");
        return;
      }

      await supabase.from("pro_upgrade_clicks").insert({
        user_id: uid,
      });

      setJoined(true);
    } finally {
      setBusy(false);
    }
  }, [email, supabase]);

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            className="paywall-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            aria-hidden
          />
          <div
            className="paywall-wrap"
            role="dialog"
            aria-modal
            aria-labelledby="paywall-title"
          >
            <motion.div
              className="paywall-modal glass-panel"
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <button
                type="button"
                className="paywall-close"
                onClick={handleClose}
                aria-label="Close"
              >
                <X size={18} />
              </button>
              <p className="paywall-badge">
                <Sparkles size={14} aria-hidden />
                Pro Coach (preview)
              </p>
              <h2 id="paywall-title" className="paywall-title text-display">
                Upgrade to unlock unlimited journaling
              </h2>
              <p className="paywall-copy text-muted">
                You&apos;ve hit the free tier ({FREE_TRADE_LIMIT} trades). Get early
                access when Pro drops —
                <span className="text-pro-gold"> leave your best email below.</span>
              </p>

              {joined ? (
                <p className="paywall-waitlist glass-panel">
                  Coming soon — you&apos;re on the waitlist. We&apos;ll email you before
                  the first Stripe invoice goes live.
                </p>
              ) : (
                <>
                  <label className="field-label" htmlFor="waitlist-email">
                    Email
                  </label>
                  <input
                    id="waitlist-email"
                    type="email"
                    className="field-input"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                  />
                  {error ? (
                    <p className="text-danger" role="alert" style={{ marginTop: "0.5rem" }}>
                      {error}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-pro-upgrade shimmer-btn"
                    style={{ width: "100%", marginTop: "1rem" }}
                    onClick={handleJoinWaitlist}
                    disabled={busy}
                  >
                    {busy ? "Saving…" : "Join waitlist"}
                  </button>
                </>
              )}

              <button type="button" className="paywall-dismiss text-muted" onClick={handleClose}>
                Maybe later
              </button>
            </motion.div>
          </div>
        </>
      ) : null}
    </AnimatePresence>
  );
}
