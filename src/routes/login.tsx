// routes/login.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import CONFIG from "@/config/config";
import { DesignOne } from "@/components/login/DesignOne";
import { DesignTwo } from "@/components/login/DesignTwo";
import { DesignThree } from "@/components/login/DesignThree";
import { DesignFour } from "@/components/login/DesignFour";
import { DesignFive } from "@/components/login/DesignFive";

export const Route = createFileRoute("/login")({
  component: Login,
});

const DESIGNS = [
  { id: 1, label: "1" },
  { id: 2, label: "2" },
  { id: 3, label: "3" },
  { id: 4, label: "4" },
  { id: 5, label: "5" },
];

// Ties a Microsoft handoff code to the tab that started sign-in, so a code
// planted in a link (login CSRF) cannot be redeemed by another browser.
const MS_NONCE_KEY = "ms_login_nonce";

function newNonce(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function Login() {
  const { login, loginWithMicrosoft, user } = useAuth();
  const navigate = useNavigate();
  const [active, setActive] = useState(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [microsoftLoading, setMicrosoftLoading] = useState(false);

  // Redirect only after the current tab's session has been validated.
  useEffect(() => {
    if (user) navigate({ to: "/projects" });
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate({ to: "/projects" });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  };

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

  const props = {
    email,
    setEmail,
    password,
    setPassword,
    error,
    loading,
    microsoftLoading,
    onMicrosoftLogin: handleMicrosoftLogin,
    onSubmit: handleLogin,
  };

  return (
    <div className="relative min-h-screen">
      {/* Design switcher */}
      {/* <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 rounded-full border border-border bg-card/90 px-2 py-1.5 shadow-elevated backdrop-blur">
        <span className="mr-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-1">
          Design
        </span>
        {DESIGNS.map((d) => (
          <button
            key={d.id}
            onClick={() => setActive(d.id)}
            className={[
              "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all duration-200",
              active === d.id
                ? "bg-brand text-white shadow-sm scale-110"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            ].join(" ")}
          >
            {d.label}
          </button>
        ))}
      </div> */}

      {active === 1 && <DesignOne {...props} />}
      {active === 2 && <DesignTwo {...props} />}
      {active === 3 && <DesignThree {...props} />}
      {active === 4 && <DesignFour {...props} />}
      {active === 5 && <DesignFive {...props} />}
    </div>
  );
}
