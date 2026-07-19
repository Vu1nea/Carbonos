import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = (import.meta.env as Record<string, string | undefined>).VITE_SUPABASE_URL;
const anonKey = (import.meta.env as Record<string, string | undefined>).VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  // Surfaced early so a missing .env is obvious rather than a cryptic auth failure.
  console.warn(
    "[CarbonOS] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set — auth will not work.",
  );
}

let instance: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (!instance) {
    instance = createClient(url ?? "", anonKey ?? "", {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return instance;
}

/**
 * Browser Supabase client, created lazily on first access. Deferring creation
 * matters for SSR: `createClient` spins up the realtime client, which needs a
 * WebSocket that Node doesn't provide — but auth only ever runs in the browser
 * (in effects / event handlers), so the client is never instantiated on the
 * server.
 */
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop, receiver) {
    const client = getClient();
    const value = Reflect.get(client as object, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
