// Runtime configuration. Values come from Vite env vars (VITE_*) so they can
// differ per environment without code changes.

function readEnv(key: string): string | undefined {
  // import.meta.env is statically replaced by Vite at build time.
  const value = (import.meta.env as Record<string, string | undefined>)[key];
  return value && value.length > 0 ? value : undefined;
}

/** Base URL of the CarbonOS FastAPI backend. */
export const API_BASE_URL = readEnv("VITE_API_URL") ?? "http://localhost:8000";
