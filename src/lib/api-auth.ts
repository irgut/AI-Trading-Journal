import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

type AuthFailure = {
  user: null;
  accessToken: null;
  response: NextResponse;
};

type AuthSuccess = {
  user: User;
  accessToken: string;
  response: null;
};

export async function requireBearerUser(
  request: Request,
): Promise<AuthFailure | AuthSuccess> {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  if (!token) {
    return {
      user: null,
      accessToken: null,
      response: NextResponse.json({ error: "Missing bearer token." }, { status: 401 }),
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return {
      user: null,
      accessToken: null,
      response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }

  return { user: data.user, accessToken: token, response: null };
}
