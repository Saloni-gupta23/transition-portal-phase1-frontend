//routes/_app.tsx

import {
  createFileRoute,
  Outlet,
  redirect,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { AppLayout } from "@/components/app-layout/AppLayout";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_app")({
  beforeLoad: () => {
    // Cheap first gate only: a token being present says nothing about whether
    // it is still valid. AuthProvider verifies it against /auth/me and clears
    // the session on 401, which is what AppLayoutWrapper below waits for.
    if (typeof window !== "undefined") {
      const token = sessionStorage.getItem("pc.token");
      if (!token) throw redirect({ to: "/login" });
    }
  },
  component: AppLayoutWrapper,
});

function AppLayoutWrapper() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!loading && !user) {
      navigate({ to: "/login", replace: true });
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}
