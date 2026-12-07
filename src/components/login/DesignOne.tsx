// components/login/DesignOne.tsx
// Sign-in page: Microsoft is the only sign-in method.
import PhoenixLogoImage from "@/assets/PhoenixLogo.png";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui-kit";

interface LoginProps {
  error: string;
  loading: boolean;
  onMicrosoftLogin: () => void;
}

export function DesignOne({ error, loading, onMicrosoftLogin }: LoginProps) {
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

            <Button
              type="button"
              size="lg"
              className="mt-8 w-full gap-3"
              disabled={loading}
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
              {loading ? "Connecting to Microsoft…" : "Sign in with Microsoft"}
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
