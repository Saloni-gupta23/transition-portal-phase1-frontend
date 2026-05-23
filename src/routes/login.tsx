import PhoenixLogoImage from "@/assets/PhoenixLogo.png";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui-kit";

export const Route = createFileRoute("/login")({
  component: Login,
});

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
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

  return (
    <div className="grid min-h-screen w-full md:grid-cols-2">
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10">
            <img
              src={PhoenixLogoImage}
              alt="Phoenix Contact"
              className="h-10 w-auto object-contain"
            />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-balance">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to access the SSC India transition control center.
          </p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-rag-red/30 bg-rag-red/10 px-3 py-2 text-sm text-rag-red">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium">
                Work email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                placeholder="name@phoenixcontact.com"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium">
                Password
              </label>
              <div className="relative">
                <input
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-10 w-full rounded-md border border-border bg-card px-3 pr-10 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  {show ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={loading}
            >
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Default password:{" "}
            <span className="font-mono font-semibold">Temp@12345</span>
          </p>
          <p className="mt-8 text-center text-[11px] text-muted-foreground">
            Internal use only · Phoenix Contact India SSC
          </p>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-gradient-hero md:block">
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="text-xs font-semibold uppercase tracking-[0.2em]">
            Transition Portal
          </div>
          <div>
            <h2 className="max-w-md text-4xl font-bold leading-tight tracking-tight">
              From Excel trackers to a precision control center.
            </h2>
            <p className="mt-4 max-w-md text-sm opacity-90">
              Govern, monitor and report every SSC India transition — from
              strategic planning through hypercare.
            </p>
          </div>
          <div className="text-[11px] opacity-75">
            © Phoenix Contact India · Confidential
          </div>
        </div>
      </div>
    </div>
  );
}
