//lib/auth.tsx

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { authService } from "@/services/authService";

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
  role?: Role
): "ALL" | "TSSC" | "CSSC" | "ITSSC" {
  if (!role) return "ALL";
  if (role === "TSSC_LEAD") return "TSSC";
  if (role === "CSSC_LEAD") return "CSSC";
  if (role === "ITSSC_LEAD") return "ITSSC";
  return "ALL";
}

function makeInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Rehydrate from localStorage on mount
  useEffect(() => {
    const stored = authService.getStoredUser();
    if (stored && authService.isAuthenticated()) {
      setUser({
        id: stored.id,
        name: stored.name,
        email: stored.email,
        role: stored.role as Role,
        initials: makeInitials(stored.name),
        mustResetPassword: stored.mustResetPassword,
      });
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authService.login(email, password);
    const u = res.data.user;
    const newUser: User = {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role as Role,
      initials: makeInitials(u.name),
      mustResetPassword: u.mustResetPassword,
    };
    setUser(newUser);
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  };

  const resetPassword = async (newPassword: string) => {
    await authService.resetPassword(newPassword);
    if (user) {
      const updated: User = { ...user, mustResetPassword: false };
      setUser(updated);
      // Update localStorage too
      const stored = authService.getStoredUser();
      if (stored) {
        localStorage.setItem(
          "pc.user",
          JSON.stringify({ ...stored, mustResetPassword: false })
        );
      }
    }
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
