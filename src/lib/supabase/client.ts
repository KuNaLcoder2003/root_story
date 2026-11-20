"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getPublicEnv } from "../env";

/** Supabase client for the browser (uses the signed-in user's session) */
export function createClient() {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
