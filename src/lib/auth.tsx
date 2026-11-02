//lib/auth.tsx

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { IdleWarningDialog } from "@/components/IdleWarningDialog";
import { authService, onAuthBroadcast } from "@/services/authService";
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

export function canUpdateTransition(role?: Role): boolean {
  return canEdit(role);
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

/** Idle time after which the "about to sign out" warning is shown. */
const IDLE_WARN_MS = 10 * 60 * 1000;
/** Idle time after which the session is ended (warning + 5 minutes). */
const IDLE_LIMIT_MS = 15 * 60 * 1000;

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

  // Warn after IDLE_WARN_MS without activity, sign out after IDLE_LIMIT_MS.
  // Activity is shared across tabs through localStorage so working in one tab
  // keeps the others alive; closing the tab already ends the session
  // (sessionStorage).
  const signedIn = !!user;
  const [idleSecondsLeft, setIdleSecondsLeft] = useState<number | null>(null);
  const idleKeepAlive = useRef<() => void>(() => {});

  useEffect(() => {
    if (!signedIn || typeof window === "undefined") return;
    const KEY = "pc.lastActivity";
    const read = () => {
      try {
        return Number(localStorage.getItem(KEY)) || Date.now();
      } catch {
        return Date.now();
      }
    };
    const write = (now: number) => {
      try {
        localStorage.setItem(KEY, String(now));
      } catch {
        /* storage unavailable */
      }
    };

    let last = Date.now();
    let warning = false;
    const touch = () => {
      // Once the warning is up, stray mouse movement must not silently dismiss
      // it — only the "Stay Signed In" button counts as a response.
      if (warning) return;
      const now = Date.now();
      if (now - last < 5000) return; // throttle writes
      last = now;
      write(now);
    };
    idleKeepAlive.current = () => {
      last = Date.now();
      warning = false;
      write(last);
      setIdleSecondsLeft(null);
    };
    write(Date.now());

    const check = async () => {
      const idle = Date.now() - read();
      if (idle >= IDLE_LIMIT_MS) {
        warning = false;
        setIdleSecondsLeft(null);
        await authService.logout();
        setUser(null);
        window.location.href = "/login";
        return;
      }
      if (idle >= IDLE_WARN_MS) {
        warning = true;
        setIdleSecondsLeft(Math.ceil((IDLE_LIMIT_MS - idle) / 1000));
      } else if (warning) {
        // Another tab confirmed the user is still here.
        warning = false;
        setIdleSecondsLeft(null);
      }
    };

    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
    ];
    events.forEach((e) =>
      window.addEventListener(e, touch, { passive: true, capture: true }),
    );
    document.addEventListener("visibilitychange", check);
    const timer = window.setInterval(check, 1000);
    void check();
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch, true));
      document.removeEventListener("visibilitychange", check);
      window.clearInterval(timer);
      idleKeepAlive.current = () => {};
      setIdleSecondsLeft(null);
    };
  }, [signedIn]);

  // Login/logout in any other tab is mirrored here.
  useEffect(
    () =>
      onAuthBroadcast({
        onLogout: () => {
          authService.clearSession();
          setUser(null);
          if (
            typeof window !== "undefined" &&
            !window.location.pathname.startsWith("/login")
          ) {
            window.location.href = "/login";
          }
        },
        onLogin: (u) =>
          setUser({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role as Role,
            initials: makeInitials(u.name),
            mustResetPassword: u.mustResetPassword,
          }),
      }),
    [],
  );

  // Rehydrate on mount, then VALIDATE against the server. Previously the
  // cached `pc.user` blob was trusted outright, so an expired token rendered a
  // fully logged-in UI whose every request then 401'd — and the blob is
  // editable in devtools, which flipped client-side role gating.
  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      if (!authService.isAuthenticated()) {
        if (!cancelled) {
          authService.clearSession();
          setLoading(false);
        }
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
      {signedIn && idleSecondsLeft !== null && (
        <IdleWarningDialog
          secondsLeft={idleSecondsLeft}
          onStay={() => idleKeepAlive.current()}
          onLogout={() => {
            void logout().finally(() => {
              window.location.href = "/login";
            });
          }}
        />
      )}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
