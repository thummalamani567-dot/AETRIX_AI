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
            const offlineMsg =
              err?.message ||
              "Failed to fetch from Supabase service. Host may be offline or unreachable.";
            // Return synthetic response to prevent unhandled rejection crashes
            return new Response(
              JSON.stringify({
                message: offlineMsg,
                msg: offlineMsg,
                error: "network_error",
                error_description: offlineMsg,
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

export function isSupabaseNetworkError(err: any): boolean {
  if (!err) return false;
  const name = String(err?.name || "");
  const status = Number(err?.status ?? -1);
  const msg = String(err?.message || "").toLowerCase();
  return (
    name === "AuthRetryableFetchError" ||
    status === 0 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    msg.includes("failed to fetch") ||
    msg.includes("network_error") ||
    msg.includes("networkerror") ||
    msg.includes("503") ||
    msg.includes("unreachable")
  );
}
