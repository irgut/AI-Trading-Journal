import { redirect } from "next/navigation";
import { LandingAuth } from "@/components/landing-auth";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect("/dashboard");

  return <LandingAuth />;
}
