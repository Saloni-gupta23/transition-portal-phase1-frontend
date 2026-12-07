//routes/_app.settings.tsx

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { Card, CardHeader, Button } from "@/components/ui-kit";
import { PageHeader } from "@/components/app-layout/AppLayout";
import { LogOut } from "lucide-react";
import { ROLE_LABEL } from "@/data/mock";

export const Route = createFileRoute("/_app/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutLoading, setLogoutLoading] = useState(false);

  const handleLogout = async () => {
    setLogoutLoading(true);
    try {
      await logout();
    } finally {
      navigate({ to: "/login" });
    }
  };

  const roleLabel = user?.role ? (ROLE_LABEL[user.role] ?? user.role) : "—";

  return (
    <div className="animate-fade-in space-y-6">
      {/* PageHeader carries its own mb-6; zero it so space-y-6 sets the gap. */}
      <div className="[&>div]:mb-0">
        <PageHeader
          title="Settings"
          subtitle="Your account details"
          actions={
            <Button
              variant="danger"
              size="sm"
              onClick={handleLogout}
              disabled={logoutLoading}
            >
              <LogOut className="h-4 w-4" />
              {logoutLoading ? "Signing out…" : "Sign Out"}
            </Button>
          }
        />
      </div>

      <Card className="max-w-2xl">
        <CardHeader
          title="Account Info"
          subtitle="Your profile and role details"
        />
        <div className="divide-y divide-border px-5 py-2">
          {[
            ["Full Name", user?.name ?? "—"],
            ["Email", user?.email ?? "—"],
            ["Role", roleLabel],
            ["Sign-in Method", "Microsoft"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex items-center justify-between gap-4 py-3"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {label}
              </span>
              <span className="text-sm font-semibold text-right max-w-[60%] break-words text-foreground">
                {value}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
