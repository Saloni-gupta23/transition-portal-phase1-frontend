//services/authService.ts

import { api } from "./api";

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    user: {
      id: number;
      name: string;
      email: string;
      role: string;
      mustResetPassword: boolean;
    };
  };
}

export interface MeResponse {
  success: boolean;
  data: {
    id: number;
    name: string;
    email: string;
    role: string;
    mustResetPassword: boolean;
    isBootstrapUser: boolean;
  };
}

export const authService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const res = await api.post<LoginResponse>("/auth/login", {
      email,
      password,
    });
    if (res.data?.token) {
      localStorage.setItem("pc.token", res.data.token);
      localStorage.setItem("pc.session.userId", String(res.data.user.id));
      localStorage.setItem("pc.user", JSON.stringify(res.data.user));
    }
    return res;
  },

  logout: async () => {
    try {
      await api.post("/auth/logout", {});
    } finally {
      localStorage.removeItem("pc.token");
      localStorage.removeItem("pc.session.userId");
      localStorage.removeItem("pc.user");
    }
  },

  me: async (): Promise<MeResponse> => {
    return api.get<MeResponse>("/auth/me");
  },

  resetPassword: async (newPassword: string) => {
    return api.post("/auth/reset-password", { newPassword });
  },

  getStoredUser: () => {
    try {
      const raw = localStorage.getItem("pc.user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem("pc.token");
  },
};
