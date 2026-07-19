import { API_BASE_URL } from "./config";

/** Error thrown for any non-2xx backend response. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public detail: string,
  ) {
    super(detail);
    this.name = "ApiError";
  }
}

// Auth token provider. Phase 2 (Supabase) registers a getter here so every
// request carries `Authorization: Bearer <token>` without api.ts importing auth.
type TokenGetter = () => string | null | undefined | Promise<string | null | undefined>;
let tokenGetter: TokenGetter | null = null;

export function setAuthTokenGetter(getter: TokenGetter | null): void {
  tokenGetter = getter;
}

async function authHeader(): Promise<Record<string, string>> {
  if (!tokenGetter) return {};
  const token = await tokenGetter();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function parseError(res: Response): Promise<never> {
  let detail = res.statusText;
  try {
    const data = await res.json();
    detail = data?.detail ?? data?.message ?? detail;
  } catch {
    // non-JSON body; keep statusText
  }
  throw new ApiError(res.status, typeof detail === "string" ? detail : JSON.stringify(detail));
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
}

/** JSON request/response against the CarbonOS backend. */
export async function apiClient<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, signal } = opts;
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    signal,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(await authHeader()),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) await parseError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Multipart upload (CSV import). */
export async function apiUpload<T>(path: string, file: File, signal?: AbortSignal): Promise<T> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    signal,
    headers: { Accept: "application/json", ...(await authHeader()) },
    body: form,
  });
  if (!res.ok) await parseError(res);
  return (await res.json()) as T;
}
