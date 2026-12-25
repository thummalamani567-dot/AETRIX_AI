import { createClient } from "@supabase/supabase-js";

let supabaseClientInstance: ReturnType<typeof createClient> | null = null;

export function getSupabase() {
  const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL;
  const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Supabase credentials missing. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables."
    );
  }

  if (!supabaseClientInstance) {
    supabaseClientInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
      global: {
        fetch: async (url, options) => {
          try {
            return await fetch(url, options);
          } catch (err: any) {
            console.warn("Supabase network fetch failed gracefully:", err?.message || err);
            // Return synthetic response to prevent unhandled rejection crashes
            return new Response(
              JSON.stringify({
                message: err?.message || "Failed to fetch from Supabase service. Host may be offline or unreachable.",
                error: "network_error",
                status: 503,
              }),
              {
                status: 503,
                statusText: "Service Unavailable",
                headers: { "Content-Type": "application/json" },
              }
            );
          }
        },
      },
    });
  }

  return supabaseClientInstance;
}

export function isSupabaseConfigured(): boolean {
  const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL;
  const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY;
  return Boolean(supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith("http"));
}
