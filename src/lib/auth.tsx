//lib/auth.tsx

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { authService } from "@/services/authService";
import { setUnauthorizedHandler } from "@/services/api";

/** Must match roles.role_key in the backend's db/setup.sql. */
export type Role =
  | "GLOBAL_BOARD"
  | "SSC_HEAD"
  | "TRANSITION_OWNER"
  | "TRANSITION_SUPPORT"
  | "TSSC_LEAD"
  | "CSSC_LEAD"
  | "ITSSC_LEAD"
  | "VIEWER";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  initials: string;
  mustResetPassword: boolean;
}

const EDIT_ROLES: Role[] = [
  "GLOBAL_BOARD",
  "SSC_HEAD",
  "TRANSITION_OWNER",
  "TRANSITION_SUPPORT",
  "TSSC_LEAD",
  "CSSC_LEAD",
  "ITSSC_LEAD",
];

export function canEdit(role?: Role): boolean {
  if (!role) return false;
  return EDIT_ROLES.includes(role);
}

export function visibleSSCFilter(
  role?: Role,
): "ALL" | "TSSC" | "CSSC" | "ITSSC" {
  if (!role) return "ALL";
  if (role === "TSSC_LEAD") return "TSSC";
  if (role === "CSSC_LEAD") return "CSSC";
  if (role === "ITSSC_LEAD") return "ITSSC";
  return "ALL";
}

export function makeInitials(name: string): string {
  if (!name) return "?";
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  return initials || "?";
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const clear = useCallback(() => {
    authService.clearSession();
    setUser(null);
  }, []);

  // Any 401 from the API layer drops the session here rather than leaving the
  // app shell rendered with a dead token.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      if (
        typeof window !== "undefined" &&
        !window.location.pathname.startsWith("/login")
      ) {
        window.location.href = "/login";
      }
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // Rehydrate on mount, then VALIDATE against the server. Previously the
  // cached `pc.user` blob was trusted outright, so an expired token rendered a
  // fully logged-in UI whose every request then 401'd — and the blob is
  // editable in devtools, which flipped client-side role gating.
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      if (!authService.isAuthenticated()) {
        if (!cancelled) setLoading(false);
        return;
      }

      // Optimistically paint from cache so there's no flash of the login page.
      const stored = authService.getStoredUser();
      if (stored && !cancelled) {
        setUser({
          id: stored.id,
          name: stored.name,
          email: stored.email,
          role: stored.role as Role,
          initials: makeInitials(stored.name),
          mustResetPassword: stored.mustResetPassword,
        });
      }

      try {
        const res = await authService.me();
        if (cancelled) return;
        const u = res.data;
        setUser({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role as Role,
          initials: makeInitials(u.name),
          mustResetPassword: u.mustResetPassword,
        });
      } catch {
        // 401 already cleared storage in the api layer.
        if (!cancelled) clear();
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    hydrate();
    return () => {
      cancelled = true;
    };
  }, [clear]);

  // Keep tabs in sync: signing out in one tab signs out the rest.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== "pc.token") return;
      if (!e.newValue) setUser(null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authService.login(email, password);
    const u = res.data.user;
    setUser({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role as Role,
      initials: makeInitials(u.name),
      mustResetPassword: u.mustResetPassword,
    });
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  };

  const resetPassword = async (
    currentPassword: string,
    newPassword: string,
  ) => {
    await authService.resetPassword(currentPassword, newPassword);
    setUser((prev) => (prev ? { ...prev, mustResetPassword: false } : prev));
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, logout, resetPassword }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
