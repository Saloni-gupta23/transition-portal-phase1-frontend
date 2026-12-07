// routes/login.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import CONFIG from "@/config/config";
import { DesignOne } from "@/components/login/DesignOne";

export const Route = createFileRoute("/login")({
  component: Login,
});

// Ties a Microsoft handoff code to the tab that started sign-in, so a code
// planted in a link (login CSRF) cannot be redeemed by another browser.
const MS_NONCE_KEY = "ms_login_nonce";

function newNonce(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function Login() {
  const { loginWithMicrosoft, user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [microsoftLoading, setMicrosoftLoading] = useState(false);

  // Redirect only after the current tab's session has been validated.
  useEffect(() => {
    if (user) navigate({ to: "/projects" });
  }, [user, navigate]);

  const handleMicrosoftLogin = () => {
    setError("");
    setMicrosoftLoading(true);
    const nonce = newNonce();
    sessionStorage.setItem(MS_NONCE_KEY, nonce);
    window.location.assign(
      `${CONFIG.API_URL}/api/v1/auth/microsoft/login?nonce=${nonce}`,
    );
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const code = params.get("microsoft_code");
    const errorCode = params.get("microsoft_error");
    if (!code && !errorCode) return;

    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${window.location.search}`,
    );

    const nonce = sessionStorage.getItem(MS_NONCE_KEY);
    sessionStorage.removeItem(MS_NONCE_KEY);

    if (errorCode) {
      const messages: Record<string, string> = {
        account_not_found:
          "No active portal account is associated with this Microsoft account.",
        oauth_failed: "Microsoft sign-in failed. Please try again.",
        invalid_state:
          "Microsoft sign-in could not be verified. Please try again.",
        account_conflict:
          "This portal account is linked to a different Microsoft account. Contact an administrator.",
      };
      setError(messages[errorCode] || "Microsoft sign-in failed.");
      return;
    }
    if (!code) return;
    if (!nonce) {
      // This tab never started a Microsoft sign-in: ignore the code.
      setError("Microsoft sign-in could not be verified. Please try again.");
      return;
    }

    setMicrosoftLoading(true);
    void loginWithMicrosoft(code, nonce)
      .then(() => navigate({ to: "/projects" }))
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : "Microsoft sign-in failed.",
        );
      })
      .finally(() => setMicrosoftLoading(false));
  }, [loginWithMicrosoft, navigate]);

  return (
    <DesignOne
      error={error}
      loading={microsoftLoading}
      onMicrosoftLogin={handleMicrosoftLogin}
    />
  );
}
