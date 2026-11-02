//services/api.ts

import CONFIG from "@/config/config";

const TOKEN_KEY = "pc.token";

/** Thrown for any non-2xx response, carrying the HTTP status. */
export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

const isBrowser = typeof window !== "undefined";

const getToken = (): string | null => {
  if (!isBrowser) return null;
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

/**
 * Called on any 401 so an expired or revoked token doesn't leave the user in a
 * half-authenticated shell where every request quietly fails. Set by
 * AuthProvider; falls back to a hard redirect.
 */
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn;
};

function handleUnauthorized() {
  if (!isBrowser) return;
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem("pc.session.userId");
    sessionStorage.removeItem("pc.user");
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("pc.session.userId");
    localStorage.removeItem("pc.user");
  } catch {
    /* storage unavailable — nothing to clear */
  }
  if (onUnauthorized) {
    onUnauthorized();
  } else if (!window.location.pathname.startsWith("/login")) {
    window.location.href = "/login";
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal;
}

async function request<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, params, signal } = options;

  let url = `${CONFIG.API_URL}/api/v1${endpoint}`;

  if (params) {
    const query = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== "")
      .map(
        ([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`,
      )
      .join("&");
    if (query) url += `?${query}`;
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  // CONFIG.API_TIMEOUT existed but nothing used it, so a hung backend hung the
  // UI forever.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CONFIG.API_TIMEOUT);
  if (signal) signal.addEventListener("abort", () => controller.abort());

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("The request timed out. Please try again.", 0);
    }
    throw new ApiError(
      "Could not reach the server. Check your connection and try again.",
      0,
    );
  }
  clearTimeout(timeoutId);

  // 204 / empty bodies, and error pages from a proxy that aren't JSON, both
  // used to blow up on `response.json()` with an unhelpful SyntaxError.
  const raw = await response.text();
  let data: unknown = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      if (!response.ok) {
        throw new ApiError(
          `Server returned ${response.status} ${response.statusText}`,
          response.status,
          raw,
        );
      }
      throw new ApiError(
        "Server returned a malformed response.",
        response.status,
        raw,
      );
    }
  }

  if (!response.ok) {
    if (response.status === 401) handleUnauthorized();
    const message =
      (data as { message?: string } | null)?.message ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, data);
  }

  return data as T;
}

export const api = {
  get: <T>(endpoint: string, params?: RequestOptions["params"]) =>
    request<T>(endpoint, { method: "GET", params }),
  post: <T>(endpoint: string, body: unknown) =>
    request<T>(endpoint, { method: "POST", body }),
  put: <T>(endpoint: string, body: unknown) =>
    request<T>(endpoint, { method: "PUT", body }),
  patch: <T>(endpoint: string, body: unknown) =>
    request<T>(endpoint, { method: "PATCH", body }),
  delete: <T>(endpoint: string) => request<T>(endpoint, { method: "DELETE" }),
};
