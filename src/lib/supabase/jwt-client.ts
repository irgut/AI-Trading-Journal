import { createServerClient } from "@supabase/ssr";

/** PostgREST calls use the user JWT so RLS applies inside route handlers. */
export function createSupabaseWithJwt(accessToken: string) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
      cookies: {
        getAll() {
          return [];
        },
        setAll() {
          /* no-op for API routes */
        },
      },
    },
  );
}
