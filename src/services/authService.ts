//services/authService.ts

import { api } from "./api";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
  mustResetPassword: boolean;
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
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(key, value);
    } catch {
      /* quota / private mode — session just won't persist */
    }
  },
  remove(key: string) {
    if (typeof window === "undefined") return;
    try {
      localStorage.removeItem(key);
    } catch {
      /* nothing to do */
    }
  },
};

function persistSession(token: string, user: AuthUser) {
  safeStorage.set(TOKEN_KEY, token);
  safeStorage.set(USER_ID_KEY, String(user.id));
  safeStorage.set(USER_KEY, JSON.stringify(user));
}

function clearSession() {
  safeStorage.remove(TOKEN_KEY);
  safeStorage.remove(USER_ID_KEY);
  safeStorage.remove(USER_KEY);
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
    return res;
  },

  logout: async () => {
    try {
      await api.post("/auth/logout", {});
    } catch {
      // A failed logout call must not strand the user in a logged-in shell.
    } finally {
      clearSession();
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
