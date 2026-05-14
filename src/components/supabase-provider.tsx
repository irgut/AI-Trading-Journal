"use client";

import { createClient } from "@/lib/supabase/client";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState } from "react";

type SupabaseCtx = {
  supabase: SupabaseClient;
  session: Session | null;
};

const Ctx = createContext<SupabaseCtx | undefined>(undefined);

export function SupabaseProvider({ children }: { children: React.ReactNode }) {
  const [supabase] = useState(() => createClient());
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    let cancelled = false;

    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setSession(data.session ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [supabase]);

  return (
    <Ctx.Provider value={{ supabase, session }}>{children}</Ctx.Provider>
  );
}

export function useSupabase() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSupabase must be used within SupabaseProvider");
  return v;
}
