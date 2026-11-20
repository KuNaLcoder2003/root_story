import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "../env";

/** Service-role client: bypasses row level security. Server-only, and only
    for trusted work (creating orders, confirming payments, webhooks). */
export function createAdminClient() {
  // "secret" key (sb_secret_…) on newer projects, "service_role" on older ones
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (typeof window !== "undefined") throw new Error("createAdminClient must not run in the browser");
  if (!key) throw new Error("Set SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) in .env.local");
  return createClient(getPublicEnv().supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}