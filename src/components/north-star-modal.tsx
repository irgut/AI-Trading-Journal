"use client";

import { useSupabase } from "@/components/supabase-provider";
import {
  EXPERIENCE_LEVELS,
  TRADING_GOALS,
  type ExperienceLevelId,
  type TradingGoalId,
  type UserProfileRow,
} from "@/types/user-profile";
import { AnimatePresence, motion } from "framer-motion";
import { Compass, X } from "lucide-react";
import { useCallback, useState } from "react";

type NorthStarModalProps = {
  open: boolean;
  onClose: () => void;
  /** When false (e.g. trade save blocked), user must pick a goal — no skip. */
  allowSkip?: boolean;
  onSaved: (profile: UserProfileRow) => void;
};

export function NorthStarModal({
  open,
  onClose,
  allowSkip = true,
  onSaved,
}: NorthStarModalProps) {
  const { supabase } = useSupabase();
  const [goal, setGoal] = useState<TradingGoalId | null>(null);
  const [experience, setExperience] = useState<ExperienceLevelId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = useCallback(async () => {
    if (!goal || !experience) {
      setError("Pick both your goal and experience band.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) return;

      const row = {
        user_id: session.user.id,
        trading_goal: goal,
        experience_level: experience,
        skipped_north_star: false,
        updated_at: new Date().toISOString(),
      };

      const { data, error: upErr } = await supabase
        .from("user_profiles")
        .upsert(row, { onConflict: "user_id" })
        .select("user_id, trading_goal, experience_level, skipped_north_star, updated_at")
        .single();

      if (upErr || !data) {
        setError(upErr?.message ?? "Could not save profile.");
        return;
      }

      onSaved(data as UserProfileRow);
      onClose();
    } finally {
      setBusy(false);
    }
  }, [experience, goal, onClose, onSaved, supabase]);

  const handleSkip = useCallback(async () => {
    if (!allowSkip) return;
    setBusy(true);
    setError(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.user) return;

      const row = {
        user_id: session.user.id,
        trading_goal: null as string | null,
        experience_level: null as string | null,
        skipped_north_star: true,
        updated_at: new Date().toISOString(),
      };

      const { data, error: upErr } = await supabase
        .from("user_profiles")
        .upsert(row, { onConflict: "user_id" })
        .select("user_id, trading_goal, experience_level, skipped_north_star, updated_at")
        .single();

      if (upErr || !data) {
        setError(upErr?.message ?? "Could not save preference.");
        return;
      }

      onSaved(data as UserProfileRow);
      onClose();
    } finally {
      setBusy(false);
    }
  }, [allowSkip, onClose, onSaved, supabase]);

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            className="paywall-backdrop"
            style={{ zIndex: 75 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={allowSkip ? () => void handleSkip() : undefined}
            aria-hidden
          />
          <div
            className="paywall-wrap"
            style={{ zIndex: 85 }}
            role="dialog"
            aria-modal
            aria-labelledby="north-star-title"
          >
            <motion.div
              className="north-star-modal glass-panel"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              {allowSkip ? (
                <button
                  type="button"
                  className="paywall-close"
                  onClick={() => void handleSkip()}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              ) : null}

              <p className="north-star-eyebrow">
                <Compass size={14} aria-hidden />
                Setting your North Star
              </p>
              <h2 id="north-star-title" className="north-star-title text-display">
                What are you optimizing for?
              </h2>
              <p className="text-muted north-star-lead">
                Your coach uses this to make feedback feel personal — not generic
                motivational noise.
              </p>

              <p className="field-label" style={{ marginTop: "1.25rem" }}>
                Main trading goal
              </p>
              <div className="north-star-goals">
                {TRADING_GOALS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    className={`north-star-chip${goal === g ? " north-star-chip--active" : ""}`}
                    onClick={() => setGoal(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>

              <p className="field-label" style={{ marginTop: "1rem" }}>
                Experience level
              </p>
              <div className="north-star-goals">
                {EXPERIENCE_LEVELS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    className={`north-star-chip${experience === e ? " north-star-chip--active" : ""}`}
                    onClick={() => setExperience(e)}
                  >
                    {e}
                  </button>
                ))}
              </div>

              {error ? (
                <p className="text-danger" role="alert" style={{ marginTop: "0.75rem" }}>
                  {error}
                </p>
              ) : null}

              <div className="north-star-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={handleSave}
                  disabled={busy}
                >
                  {busy ? "Saving…" : "Save & continue"}
                </button>
                {allowSkip ? (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={handleSkip}
                    disabled={busy}
                  >
                    I&apos;ll do this later
                  </button>
                ) : null}
              </div>
            </motion.div>
          </div>
        </>
      ) : null}
    </AnimatePresence>
  );
}
