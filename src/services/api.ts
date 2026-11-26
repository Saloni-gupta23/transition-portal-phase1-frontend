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
  /** Overrides CONFIG.API_TIMEOUT (ms) for slow requests such as uploads. */
  timeout?: number;
  /** Return the body as a file instead of parsing JSON (errors stay JSON). */
  asFile?: boolean;
}

/** A downloaded file and the name the server gave it, if any. */
export interface DownloadedFile {
  blob: Blob;
  fileName: string | null;
}

/** Reads `filename*=UTF-8''...` or `filename="..."` from Content-Disposition. */
function fileNameFrom(disposition: string | null): string | null {
  if (!disposition) return null;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  if (star) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      /* fall back to the plain parameter */
    }
  }
  return /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? null;
}

async function request<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, params, signal, timeout, asFile } = options;
  const isForm = body instanceof FormData;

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
  // FormData sets its own multipart Content-Type, boundary included.
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";

  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  // CONFIG.API_TIMEOUT existed but nothing used it, so a hung backend hung the
  // UI forever.
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    timeout ?? CONFIG.API_TIMEOUT,
  );
  if (signal) signal.addEventListener("abort", () => controller.abort());

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: isForm
        ? body
        : body !== undefined
          ? JSON.stringify(body)
          : undefined,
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

  if (asFile && response.ok) {
    return {
      blob: await response.blob(),
      fileName: fileNameFrom(response.headers.get("Content-Disposition")),
    } as T;
  }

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
  /** Multipart POST; `timeout` in ms overrides the default. */
  upload: <T>(endpoint: string, form: FormData, timeout?: number) =>
    request<T>(endpoint, { method: "POST", body: form, timeout }),
  /** GET a file (e.g. an .xlsx export); `timeout` in ms overrides the default. */
  download: (
    endpoint: string,
    params?: RequestOptions["params"],
    timeout?: number,
  ) =>
    request<DownloadedFile>(endpoint, {
      method: "GET",
      params,
      timeout,
      asFile: true,
    }),
};

/** Hands a downloaded file to the browser's "save" flow. */
export function saveFile({ blob, fileName }: DownloadedFile, fallbackName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName || fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a moment to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
