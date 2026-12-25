/**
 * Centralized frontend runtime configuration.
 * Only public VITE_* environment variables are exposed here.
 * All secrets (GEMINI_API_KEY, SUPABASE_SERVICE_ROLE_KEY) stay strictly on the backend.
 */
export const frontendConfig = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, ""),
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || "",
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || "",
};
