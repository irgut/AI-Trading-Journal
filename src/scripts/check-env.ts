/**
 * Launch checklist — fails fast when required env vars are missing.
 * Run via: npm run check-env (or prebuild).
 */

const REQUIRED = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "OPENAI_API_KEY",
] as const;

const RECOMMENDED = ["NEXT_PUBLIC_APP_URL"] as const;

function main() {
  const missing = REQUIRED.filter((k) => !process.env[k]?.trim());

  if (missing.length > 0) {
    console.error(
      "[check-env] Missing required environment variables:\n  - " +
        missing.join("\n  - "),
    );
    process.exit(1);
  }

  const soft = RECOMMENDED.filter((k) => !process.env[k]?.trim());
  if (soft.length > 0) {
    console.warn(
      "[check-env] Optional but recommended for sharing / tweets:\n  - " +
        soft.join("\n  - "),
    );
  }

  console.log("[check-env] Supabase + OpenAI configuration looks OK.");
}

main();
