//routes/_app.settings.tsx

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { Card, CardHeader, Button } from "@/components/ui-kit";
import { PageHeader } from "@/components/app-layout/AppLayout";
import { CheckCircle2, AlertCircle, Eye, EyeOff, LogOut } from "lucide-react";
import { ROLE_LABEL } from "@/data/mock";

export const Route = createFileRoute("/_app/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { user, logout, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    if (!currentPassword) {
      setError("Please enter your current password.");
      return;
    }
    if (newPassword !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    // Mirrors the server-side rule in authController.validatePassword.
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError("Password must contain at least one letter and one number.");
      return;
    }
    // A forced first-login reset is the only reason the user is parked on
    // this page, so send them to the dashboard once it succeeds. A voluntary
    // change stays put and just shows the success note below.
    const wasForcedReset = !!user?.mustResetPassword;
    setLoading(true);
    try {
      await resetPassword(currentPassword, newPassword);
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirm("");
      if (wasForcedReset) {
        toast.success("Password updated.", {
          description: "The portal is unlocked. Welcome in.",
        });
        // replace: the forced settings page should not be reachable with Back.
        navigate({ to: "/projects", replace: true });
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to reset password.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLogoutLoading(true);
    try {
      await logout();
    } finally {
      navigate({ to: "/login" });
    }
  };

  const roleLabel = user?.role ? (ROLE_LABEL[user.role] ?? user.role) : "—";
  // Microsoft-only users have no password, so there is nothing to change.
  // Unknown (older stored session) counts as having one.
  const hasPassword = user?.hasPassword !== false;

  return (
    <div className="animate-fade-in space-y-6">
      {/* PageHeader carries its own mb-6; zero it so space-y-6 sets the gap. */}
      <div className="[&>div]:mb-0">
        <PageHeader
          title="Settings"
          subtitle="Manage your account and security preferences"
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

      {user?.mustResetPassword && (
        <div className="flex items-start gap-3 rounded-xl border border-rag-amber/30 bg-rag-amber/10 px-4 py-3 text-sm text-yellow-700 dark:text-yellow-400">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rag-amber" />
          <div>
            <p className="font-semibold">
              Set a new password to unlock the portal.
            </p>
            <p className="mt-0.5">
              You are still on the temporary password, so the dashboard,
              transitions and DOI pages will stay empty until you change it.
              Enter your temporary password as the current password below.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account Info */}
        <Card className="flex flex-col">
          <CardHeader
            title="Account Info"
            subtitle="Your profile and role details"
          />
          {/* flex-1 rows share the card's height (it matches the taller
              Change Password card), so there is no empty gap at the bottom. */}
          <div className="flex flex-1 flex-col divide-y divide-border px-5 py-2">
            {[
              ["Full Name", user?.name ?? "—"],
              ["Email", user?.email ?? "—"],
              ["Role", roleLabel],
              hasPassword
                ? [
                    "Password Status",
                    user?.mustResetPassword
                      ? "Temporary — please reset"
                      : "Custom password set",
                  ]
                : ["Sign-in Method", "Microsoft"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex flex-1 items-center justify-between gap-4 py-3"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {label}
                </span>
                <span
                  className={`text-sm font-semibold text-right max-w-[60%] break-words ${
                    label === "Password Status" && user?.mustResetPassword
                      ? "text-rag-amber"
                      : "text-foreground"
                  }`}
                >
                  {value}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Change Password */}
        {hasPassword && (
          <Card>
            <CardHeader
              title="Change Password"
              subtitle="Set a new password for your account"
            />
            <form onSubmit={handleReset} className="space-y-4 px-5 py-5">
              {/* The API now requires proof of possession — a stolen token used
                to be enough to take over the account. */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Current Password <span className="text-rag-red">*</span>
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Your current password"
                  className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  New Password <span className="text-rag-red">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="Min. 8 characters"
                    className="h-9 w-full rounded-md border border-border bg-surface px-3 pr-10 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((shown) => !shown)}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                    aria-label={
                      showNewPassword
                        ? "Hide new password"
                        : "Show new password"
                    }
                    aria-pressed={showNewPassword}
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Confirm Password <span className="text-rag-red">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                    placeholder="Repeat new password"
                    className="h-9 w-full rounded-md border border-border bg-surface px-3 pr-10 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((shown) => !shown)}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    aria-pressed={showConfirmPassword}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {confirm.length > 0 && (
                  <p
                    className={`mt-1.5 flex items-center gap-1.5 text-xs font-medium ${
                      newPassword === confirm
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-rag-red"
                    }`}
                    role="status"
                  >
                    {newPassword === confirm ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Passwords match
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-3.5 w-3.5" /> Passwords do not
                        match
                      </>
                    )}
                  </p>
                )}
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-lg border border-rag-red/30 bg-rag-red/10 px-3 py-2 text-sm text-rag-red">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {error}
                </div>
              )}
              {success && (
                <div className="flex items-center gap-2 rounded-lg border border-rag-green/30 bg-rag-green/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" /> Password changed
                  successfully!
                </div>
              )}

              <Button type="submit" disabled={loading}>
                {loading ? "Saving…" : "Save New Password"}
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
