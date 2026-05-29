// components/login/DesignFive.tsx
import PhoenixLogoImage from "@/assets/PhoenixLogo.png";
import Design5Image from "@/assets/Design5Image.png";
import { useState } from "react";
import { Eye, EyeOff, AlertCircle, ArrowRight } from "lucide-react";

interface LoginProps {
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  error: string;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function DesignFive({
  email,
  setEmail,
  password,
  setPassword,
  error,
  loading,
  onSubmit,
}: LoginProps) {
  const [show, setShow] = useState(false);

  return (
    <div className="flex min-h-screen w-full">
      {/* LEFT — image fills edge to edge, zoomed into center */}
      <div
        className="relative hidden w-[48%] lg:flex overflow-hidden"
        style={{ backgroundColor: "#f0ede8", minHeight: "100vh" }}
      >
        <img
          src={Design5Image}
          alt="Phoenix Contact Engineering"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: "center center", transform: "scale(1.05)" }}
        />
        {/* Right edge fade — blends into the teal panel */}
        <div
          className="absolute inset-y-0 right-0 w-24"
          style={{
            background: "linear-gradient(to right, transparent, #007982)",
          }}
        />
      </div>

      {/* RIGHT — teal gradient + wavy curve on left edge + white card area */}
      <div
        className="relative flex flex-1 flex-col overflow-hidden"
        style={{
          background:
            "linear-gradient(160deg, #007982 0%, #005f68 40%, #003d44 75%, #002830 100%)",
        }}
      >
        {/* Dot grid overlay — subtle */}
        <svg
          className="absolute inset-0 h-full w-full opacity-[0.07]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="dots5"
              x="0"
              y="0"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1.5" cy="1.5" r="1" fill="white" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots5)" />
        </svg>

        {/* Wavy curve on LEFT edge — white, creates the separation from image */}
        <svg
          className="absolute left-0 top-0 h-full"
          style={{ width: "60px" }}
          viewBox="0 0 60 900"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0,0 C30,150 -20,300 25,450 C60,600 10,750 0,900 L0,900 L0,0 Z"
            fill="white"
            opacity="0.06"
          />
          <path
            d="M0,0 C20,200 -10,400 15,600 C35,750 5,850 0,900 L0,900 L0,0 Z"
            fill="white"
            opacity="0.04"
          />
        </svg>

        {/* Decorative circles — same as Design 4 */}
        <div
          className="absolute -right-20 -top-20 h-72 w-72 rounded-full opacity-10"
          style={{ backgroundColor: "white" }}
        />
        <div
          className="absolute -bottom-16 right-8 h-48 w-48 rounded-full opacity-10"
          style={{ backgroundColor: "#96be0d" }}
        />

        {/* Top bar — logo on white pill so it stays readable */}
        <div className="relative z-10 flex items-center justify-end px-10 py-6">
          <div className="rounded-xl bg-white px-3 py-1.5 shadow-sm">
            <img
              src={PhoenixLogoImage}
              alt="Phoenix Contact"
              className="h-7 w-auto object-contain"
            />
          </div>
        </div>

        {/* Form — vertically centered */}
        <div className="relative z-10 flex flex-1 items-center justify-center px-8 pb-12">
          <div className="w-full max-w-[380px]">
            {/* Heading */}
            <h1 className="text-[28px] font-bold tracking-tight text-white">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-white/60">
              Sign in to access the SSC India transition control center.
            </p>

            {error && (
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-300/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={onSubmit} className="mt-7 space-y-4">
              {/* Email */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-white/60">
                  Work Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@phoenixcontact.com"
                  className="h-11 w-full rounded-xl border border-white/20 bg-white/10 px-4 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-white/40 focus:bg-white/15 focus:ring-2 focus:ring-white/10 backdrop-blur"
                />
              </div>

              {/* Password */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-white/60">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="h-11 w-full rounded-xl border border-white/20 bg-white/10 px-4 pr-12 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-white/40 focus:bg-white/15 focus:ring-2 focus:ring-white/10 backdrop-blur"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 transition-colors hover:text-white/70"
                  >
                    {show ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="group mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#96be0d] text-sm font-bold text-white shadow-md transition hover:bg-[#7fa50b] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-8 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[11px] text-white/30">
                Phoenix Contact India SSC
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
