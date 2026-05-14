"use client";

import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { motion } from "framer-motion";
import { Activity, Brain, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSupabase } from "@/components/supabase-provider";

export function LandingAuth() {
  const { supabase } = useSupabase();
  const router = useRouter();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        router.refresh();
        router.push("/dashboard");
      }
    });

    return () => subscription.unsubscribe();
  }, [router, supabase]);

  return (
    <div className="landing-page">
      <div className="container landing-grid">
        <motion.section
          className="landing-hero glass-panel glass-panel--accent"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] as const }}
        >
          <p className="landing-eyebrow text-accent">
            <Sparkles size={14} aria-hidden />
            Mindset-first journaling
          </p>
          <h1 className="landing-title text-display">
            Turn every trade into{" "}
            <span className="text-accent">actionable clarity</span>.
          </h1>
          <p className="landing-lead text-muted">
            AI Trading Journal pairs execution logs with psychological coaching —
            firm, insightful, and built for serious traders who audit process,
            not just P&amp;L.
          </p>
          <ul className="landing-points">
            <li>
              <Activity size={18} className="text-success" aria-hidden />
              Daily mindset &amp; discipline snapshots
            </li>
            <li>
              <Brain size={18} className="text-accent" aria-hidden />
              GPT-4o psychology breakdowns per trade
            </li>
          </ul>
        </motion.section>

        <motion.section
          className="landing-auth glass-panel auth-ui-root"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.5,
            delay: 0.08,
            ease: [0.22, 1, 0.36, 1] as const,
          }}
        >
          <h2 className="auth-heading text-display">Sign in to your journal</h2>
          <p className="auth-sub text-muted">
            Email &amp; password — ships fast, iterates faster.
          </p>
          <div className="auth-box">
            <Auth
              supabaseClient={supabase}
              appearance={{
                theme: ThemeSupa,
                variables: {
                  default: {
                    colors: {
                      brand: "#0070F3",
                      brandAccent: "#005bcc",
                      brandButtonText: "white",
                      defaultButtonBackground: "#0070F3",
                      defaultButtonBackgroundHover: "#1a7fff",
                      inputBackground: "#0a0a0b",
                      inputBorder: "rgba(255,255,255,0.08)",
                      inputBorderHover: "rgba(0,112,243,0.45)",
                      inputBorderFocus: "#0070F3",
                      inputText: "#f4f4f5",
                      inputLabelText: "#a1a1aa",
                      anchorTextColor: "#0070F3",
                      anchorTextHoverColor: "#4da3ff",
                    },
                    radii: {
                      borderRadiusButton: "12px",
                      inputBorderRadius: "12px",
                    },
                  },
                },
              }}
              providers={[]}
              redirectTo={
                typeof window !== "undefined"
                  ? `${window.location.origin}/auth/callback`
                  : undefined
              }
              magicLink={false}
              showLinks
            />
          </div>
        </motion.section>
      </div>
    </div>
  );
}
