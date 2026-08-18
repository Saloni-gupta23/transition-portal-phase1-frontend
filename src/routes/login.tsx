// routes/login.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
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

function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [active, setActive] = useState(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ── Redirect if already signed in (also handles cross-tab sign-in) ────────
  // AuthProvider validates the stored token against /auth/me on mount, so this
  // only needs to react to `user`. It used to hard-navigate with
  // window.location.href on any token being present, throwing away the SPA and
  // trusting a token it had not checked.
  useEffect(() => {
    if (user) navigate({ to: "/projects" });
  }, [user, navigate]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "pc.token" && e.newValue) {
        // Another tab signed in. A reload is the simplest way to pick up the
        // new session in this tab's auth context.
        window.location.reload();
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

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

  const props = {
    email,
    setEmail,
    password,
    setPassword,
    error,
    loading,
    onSubmit: handleLogin,
  };

  return (
    <div className="relative min-h-screen">
      {/* Design switcher */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 rounded-full border border-border bg-card/90 px-2 py-1.5 shadow-elevated backdrop-blur">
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
      </div>

      {active === 1 && <DesignOne {...props} />}
      {active === 2 && <DesignTwo {...props} />}
      {active === 3 && <DesignThree {...props} />}
      {active === 4 && <DesignFour {...props} />}
      {active === 5 && <DesignFive {...props} />}
    </div>
  );
}
