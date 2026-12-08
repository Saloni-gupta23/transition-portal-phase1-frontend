/**
 * The backend URL is set at runtime, so one image works in every environment:
 * - on the server, from the API_URL environment variable (Kubernetes sets it);
 * - in the browser, from `window.__APP_CONFIG__`, which the server writes into
 *   every page (see RootShell in routes/__root.tsx).
 * VITE_API_URL (compiled in at build time) and the defaults below are only
 * fallbacks, for `vite dev` and builds run without API_URL.
 */
declare global {
  interface Window {
    __APP_CONFIG__?: { API_URL?: string };
  }
}

/** The runtime API URL, or undefined when none is configured. */
export function runtimeApiUrl(): string | undefined {
  if (typeof window !== "undefined") {
    return window.__APP_CONFIG__?.API_URL?.trim() || undefined;
  }
  const env = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process?.env;
  return env?.API_URL?.trim() || undefined;
}

const EXPLICIT_API_URL = import.meta.env.VITE_API_URL?.trim();

const CONFIG = {
  /** True for `vite build` (production), false for `vite dev`. */
  DEPLOYMENT: import.meta.env.PROD,
  LOCAL_API_URL: "https://pxc-cip-tms.aks-staging.europe.phoenixcontact.com/",
  PRODUCTION_API_URL: EXPLICIT_API_URL || "http://127.0.0.1:81",
  get API_URL(): string {
    const runtime = runtimeApiUrl();
    if (runtime) return runtime;
    if (EXPLICIT_API_URL) return EXPLICIT_API_URL;
    return this.DEPLOYMENT ? this.PRODUCTION_API_URL : this.LOCAL_API_URL;
  },
  API_TIMEOUT: 30000,
  APP_NAME: "Phoenix Contact Transition Portal",
  APP_VERSION: "1.0.0",
};

export default CONFIG;
