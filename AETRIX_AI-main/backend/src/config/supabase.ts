import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

let supabaseAdminInstance: SupabaseClient | null = null;

/**
 * Checks whether backend Supabase credentials are configured.
 * Secret service role credentials remain exclusively in backend environment variables.
 */
export function isSupabaseBackendConfigured(): boolean {
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY;
  return Boolean(env.SUPABASE_URL && key);
}

/**
 * Returns a lazy-initialized Supabase client for server-side operations.
 * Prefers SUPABASE_SERVICE_ROLE_KEY when provided.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const supabaseUrl = env.SUPABASE_URL;
  const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Backend Supabase credentials missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env."
    );
  }

  if (!supabaseAdminInstance) {
    supabaseAdminInstance = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return supabaseAdminInstance;
}
