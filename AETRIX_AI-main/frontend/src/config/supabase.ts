import { createClient } from "@supabase/supabase-js";
import { frontendConfig } from "./env";

let supabaseClientInstance: ReturnType<typeof createClient> | null = null;

/**
 * Browser-safe Supabase client using only the public anon key.
 * Service role / secret credentials must remain exclusively in backend/.env.
 */
export function getSupabase() {
  const { supabaseUrl, supabaseAnonKey } = frontendConfig;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Supabase credentials missing. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables."
    );
  }

  if (!supabaseClientInstance) {
    supabaseClientInstance = createClient(supabaseUrl, supabaseAnonKey);
  }

  return supabaseClientInstance;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(frontendConfig.supabaseUrl && frontendConfig.supabaseAnonKey);
}
