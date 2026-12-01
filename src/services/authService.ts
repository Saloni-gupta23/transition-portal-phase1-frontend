//services/authService.ts

import { api } from "./api";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
  mustResetPassword: boolean;
  /** False for Microsoft-only users. Absent from password-login responses. */
  hasPassword?: boolean;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    user: AuthUser;
  };
}

export interface MeResponse {
  success: boolean;
  data: AuthUser & { isBootstrapUser: boolean };
}

const TOKEN_KEY = "pc.token";
const USER_KEY = "pc.user";
const USER_ID_KEY = "pc.session.userId";

const safeStorage = {
  get(key: string): string | null {
    if (typeof window === "undefined") return null;
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    if (typeof window === "undefined") return;
    try {
      sessionStorage.setItem(key, value);
    } catch {
      /* quota / private mode — session just won't persist */
    }
  },
  remove(key: string) {
    if (typeof window === "undefined") return;
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* nothing to do */
    }
  },
};

function clearLegacySession() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_ID_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* legacy storage may be unavailable */
  }
}

function persistSession(token: string, user: AuthUser) {
  safeStorage.set(TOKEN_KEY, token);
  safeStorage.set(USER_ID_KEY, String(user.id));
  safeStorage.set(USER_KEY, JSON.stringify(user));
  clearLegacySession();
}

function clearSession() {
  safeStorage.remove(TOKEN_KEY);
  safeStorage.remove(USER_ID_KEY);
  safeStorage.remove(USER_KEY);
  clearLegacySession();
}

// Sessions live in sessionStorage, which is per-tab (and copied into duplicated
// tabs), so other tabs can't see a logout. Broadcast it instead.
const LOGOUT_CHANNEL = "pc.auth";

function broadcastLogout() {
  if (typeof BroadcastChannel === "undefined") return;
  try {
    const ch = new BroadcastChannel(LOGOUT_CHANNEL);
    ch.postMessage("logout");
    ch.close();
  } catch {
    /* best effort */
  }
}

function broadcastLogin(token: string, user: AuthUser) {
  if (typeof BroadcastChannel === "undefined") return;
  try {
    const ch = new BroadcastChannel(LOGOUT_CHANNEL);
    ch.postMessage({ type: "login", token, user });
    ch.close();
  } catch {
    /* best effort */
  }
}

/** Adopt a session started in another tab (used by tabs still on /login). */
function adoptSession(token: string, user: AuthUser) {
  persistSession(token, user);
}

export function onAuthBroadcast(handlers: {
  onLogout: () => void;
  onLogin: (user: AuthUser) => void;
}): () => void {
  if (typeof BroadcastChannel === "undefined") return () => {};
  const ch = new BroadcastChannel(LOGOUT_CHANNEL);
  ch.onmessage = (e) => {
    if (e.data === "logout") {
      handlers.onLogout();
    } else if (e.data?.type === "login" && e.data.token && e.data.user) {
      // Only tabs without a session of their own follow a login elsewhere.
      if (safeStorage.get(TOKEN_KEY)) return;
      adoptSession(e.data.token, e.data.user);
      handlers.onLogin(e.data.user as AuthUser);
    }
  };
  return () => ch.close();
}

export const authService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const res = await api.post<LoginResponse>("/auth/login", {
      email,
      password,
    });
    if (!res?.success || !res.data?.token) {
      throw new Error(res?.message || "Login failed.");
    }
    persistSession(res.data.token, res.data.user);
    broadcastLogin(res.data.token, res.data.user);
    return res;
  },

  loginWithMicrosoft: async (
    code: string,
    nonce: string,
  ): Promise<LoginResponse> => {
    const res = await api.post<LoginResponse>("/auth/microsoft/exchange", {
      code,
      nonce,
    });
    if (!res?.success || !res.data?.token) {
      throw new Error(res?.message || "Microsoft sign-in failed.");
    }
    persistSession(res.data.token, res.data.user);
    broadcastLogin(res.data.token, res.data.user);
    return res;
  },

  logout: async () => {
    try {
      await api.post("/auth/logout", {});
    } catch {
      // A failed logout call must not strand the user in a logged-in shell.
    } finally {
      clearSession();
      broadcastLogout();
    }
  },

  me: async (): Promise<MeResponse> => {
    return api.get<MeResponse>("/auth/me");
  },

  /**
   * The API requires the current password (a stolen token used to be enough to
   * take over the account) and returns a replacement token, because changing
   * the password invalidates every previously issued one.
   */
  resetPassword: async (currentPassword: string, newPassword: string) => {
    const res = await api.post<{
      success: boolean;
      message: string;
      data: { mustResetPassword: boolean; token?: string };
    }>("/auth/reset-password", { currentPassword, newPassword });

    if (res?.data?.token) {
      safeStorage.set(TOKEN_KEY, res.data.token);
      const stored = authService.getStoredUser();
      if (stored) {
        safeStorage.set(
          USER_KEY,
          JSON.stringify({ ...stored, mustResetPassword: false }),
        );
      }
    }
    return res;
  },

  getStoredUser: (): AuthUser | null => {
    try {
      const raw = safeStorage.get(USER_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  },

  clearSession,

  isAuthenticated: (): boolean => !!safeStorage.get(TOKEN_KEY),
};
