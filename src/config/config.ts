const CONFIG = {
  DEPLOYMENT: true,
  LOCAL_API_URL: "http://localhost:81",
  PRODUCTION_API_URL: import.meta.env.VITE_API_URL || "http://13.233.74.65:81",
  get API_URL() {
    return this.DEPLOYMENT ? this.PRODUCTION_API_URL : this.LOCAL_API_URL;
  },
  API_TIMEOUT: 30000,
  APP_NAME: "Phoenix Contact Transition Portal",
  APP_VERSION: "1.0.0",
} as const;

export default CONFIG;

// Hello
