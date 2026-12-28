"use client";

export class ClientApiError extends Error {
  constructor(message: string, public status: number, public code: string, public fields?: Record<string, string[] | undefined>) { super(message); }
}

let csrfPromise: Promise<string> | null = null;
async function csrfToken(): Promise<string> {
  if (!csrfPromise) {
    csrfPromise = fetch("/api/auth/csrf", { credentials: "same-origin" }).then(async (response) => {
      const payload = await response.json();
      if (!response.ok) throw new Error("Could not initialize a secure session.");
      return payload.data.token as string;
    }).catch((error) => { csrfPromise = null; throw error; });
  }
  return csrfPromise;
}

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const method = options.method || "GET";
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (!["GET", "HEAD"].includes(method)) headers["x-csrf-token"] = await csrfToken();
  const response = await fetch(path, { method, headers, credentials: "same-origin", body: options.body === undefined ? undefined : JSON.stringify(options.body) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (payload.code === "csrf_failed") csrfPromise = null;
    throw new ClientApiError(payload.error || "Request failed.", response.status, payload.code || "request_error", payload.fields);
  }
  return payload.data as T;
}
