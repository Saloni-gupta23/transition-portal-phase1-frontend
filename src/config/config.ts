/**
 * `DEPLOYMENT` used to be a hardcoded `false`, so every production build
 * shipped pointing at http://localhost:81 and VITE_API_URL was dead config.
 * The mode is now derived from the build environment, with VITE_API_URL as an
 * explicit override for either mode.
 */
const EXPLICIT_API_URL = import.meta.env.VITE_API_URL?.trim();

const CONFIG = {
  /** True for `vite build` (production), false for `vite dev`. */
  DEPLOYMENT: import.meta.env.PROD,
  LOCAL_API_URL: "https://pxc-cip-tms.aks-staging.europe.phoenixcontact.com/",
  PRODUCTION_API_URL: EXPLICIT_API_URL || "http://127.0.0.1:81",
  get API_URL(): string {
    if (EXPLICIT_API_URL) return EXPLICIT_API_URL;
    return this.DEPLOYMENT ? this.PRODUCTION_API_URL : this.LOCAL_API_URL;
  },
  API_TIMEOUT: 30000,
  APP_NAME: "Phoenix Contact Transition Portal",
  APP_VERSION: "1.0.0",
};

export default CONFIG;
