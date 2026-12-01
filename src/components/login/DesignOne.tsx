// components/login/DesignOne.tsx
// Current design — logo moved to top right of form panel
import PhoenixLogoImage from "@/assets/PhoenixLogo.png";
import { useState } from "react";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui-kit";

interface LoginProps {
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  error: string;
  loading: boolean;
  microsoftLoading: boolean;
  onMicrosoftLogin: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function DesignOne({
  email,
  setEmail,
  password,
  setPassword,
  error,
  loading,
  microsoftLoading,
  onMicrosoftLogin,
  onSubmit,
}: LoginProps) {
  const [show, setShow] = useState(false);

  return (
    <div className="grid min-h-screen w-full md:grid-cols-2">
      {/* LEFT — branded gradient panel */}
      <div className="relative hidden overflow-hidden bg-gradient-hero md:block">
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="text-xs font-semibold uppercase tracking-[0.2em]">
            Transition Portal
          </div>
          <div>
            <h2 className="max-w-md text-4xl font-bold leading-tight tracking-tight">
              Your future, engineered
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

      {/* RIGHT — login form */}
      <div className="flex flex-col">
        {/* Top bar — logo top right */}
        <div className="flex items-center justify-end px-8 py-6">
          <img
            src={PhoenixLogoImage}
            alt="Phoenix Contact"
            className="h-8 w-auto object-contain"
          />
        </div>

        {/* Form — vertically centered */}
        <div className="flex flex-1 items-center justify-center px-6 pb-12">
          <div className="w-full max-w-sm">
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

            <form onSubmit={onSubmit} className="mt-8 space-y-4">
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
                disabled={loading || microsoftLoading}
              >
                {loading ? "Signing in…" : "Sign in"}
              </Button>
            </form>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                  Or
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full gap-3"
              disabled={loading || microsoftLoading}
              onClick={onMicrosoftLogin}
            >
              <span
                className="grid h-4 w-4 grid-cols-2 gap-0.5"
                aria-hidden="true"
              >
                <span className="bg-[#f25022]" />
                <span className="bg-[#7fba00]" />
                <span className="bg-[#00a4ef]" />
                <span className="bg-[#ffb900]" />
              </span>
              {microsoftLoading
                ? "Connecting to Microsoft…"
                : "Sign in with Microsoft"}
            </Button>

            <p className="mt-8 text-center text-[11px] text-muted-foreground">
              Internal use only · Phoenix Contact India SSC
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
