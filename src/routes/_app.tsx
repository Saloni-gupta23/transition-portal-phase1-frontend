//routes/_app.tsx

import {
  createFileRoute,
  Outlet,
  redirect,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { AppLayout } from "@/components/app-layout/AppLayout";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_app")({
  beforeLoad: () => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("pc.token");
      if (!token) throw redirect({ to: "/login" });
    }
  },
  component: AppLayoutWrapper,
});

function AppLayoutWrapper() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate({ to: "/login" });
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
