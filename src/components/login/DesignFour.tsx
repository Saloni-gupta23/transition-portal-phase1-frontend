// components/login/DesignFour.tsx
// Aesthetic, lightweight, airy — soft warm whites, teal accents,
// full-bleed split with a subtle dot-grid texture on the left,
// clean card on the right. Feels premium without being heavy.
import PhoenixLogoImage from "@/assets/PhoenixLogo.png";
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

export function DesignFour({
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
    <div className="flex min-h-screen w-full bg-white">
      {/* LEFT — soft teal panel with dot grid */}
      <div
        className="relative hidden w-[45%] flex-col overflow-hidden lg:flex"
        style={{
          background:
            "linear-gradient(145deg, #007982 0%, #005f68 60%, #003d44 100%)",
        }}
      >
        {/* Dot grid overlay */}
        <svg
          className="absolute inset-0 h-full w-full opacity-10"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="dots4"
              x="0"
              y="0"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="1.2" fill="white" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots4)" />
        </svg>

        {/* Large decorative circle */}
        <div
          className="absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-10"
          style={{ backgroundColor: "white" }}
        />
        <div
          className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full opacity-10"
          style={{ backgroundColor: "#96be0d" }}
        />

        {/* Content */}
        <div className="relative flex h-full flex-col justify-between px-10 py-10">
          {/* Logo */}
          <img
            src={PhoenixLogoImage}
            alt="Phoenix Contact"
            className="h-8 w-auto object-contain brightness-0 invert"
          />

          {/* Center content */}
          <div>
            {/* Tag */}
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 backdrop-blur">
              <div className="h-1.5 w-1.5 rounded-full bg-[#96be0d]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80">
                SSC India · Transition Portal
              </span>
            </div>

            <h2 className="text-3xl font-bold leading-tight text-white">
              Transitions,
              <br />
              tracked from
              <br />
              <span className="text-[#96be0d]">day one.</span>
            </h2>

            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
              From strategic planning to steady-state monitoring — every
              milestone, every team, one place.
            </p>

            {/* Stat pills */}
            <div className="mt-8 flex flex-wrap gap-3">
              {[
                { label: "DOI Stages", value: "5" },
                { label: "SSC Types", value: "3" },
                { label: "India SSC", value: "v1.0" },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-lg border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur"
                >
                  <div className="text-lg font-bold text-white">{s.value}</div>
                  <div className="text-[10px] text-white/50">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <p className="text-[10px] text-white/25">
            © Phoenix Contact India · Confidential
          </p>
        </div>
      </div>

      {/* RIGHT — clean airy form */}
      <div className="flex flex-1 flex-col">
        {/* Top bar */}
        <div className="flex items-center justify-between px-10 py-6">
          {/* Mobile logo */}
          <div className="lg:hidden">
            <img
              src={PhoenixLogoImage}
              alt="Phoenix Contact"
              className="h-7 w-auto object-contain"
            />
          </div>
          <div className="hidden lg:block" />
          <span className="text-[11px] text-gray-400">Internal use only</span>
        </div>

        {/* Form — vertically centered */}
        <div className="flex flex-1 items-center justify-center px-8 pb-12">
          <div className="w-full max-w-[380px]">
            {/* Logo on right panel for desktop */}
            <div className="mb-10 hidden lg:block">
              <img
                src={PhoenixLogoImage}
                alt="Phoenix Contact"
                className="h-8 w-auto object-contain"
              />
            </div>

            <h1 className="text-[28px] font-bold tracking-tight text-gray-900">
              Sign in
            </h1>
            <p className="mt-1.5 text-sm text-gray-400">
              Access your Phoenix Contact SSC dashboard.
            </p>

            {error && (
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={onSubmit} className="mt-7 space-y-5">
              {/* Email */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-500">
                  Work Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@phoenixcontact.com"
                  className="h-12 w-full rounded-xl border border-gray-200 px-4 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-300 focus:border-[#007982] focus:ring-2 focus:ring-[#007982]/10"
                />
              </div>

              {/* Password */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-500">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="h-12 w-full rounded-xl border border-gray-200 px-4 pr-12 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-300 focus:border-[#007982] focus:ring-2 focus:ring-[#007982]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 transition-colors hover:text-gray-500"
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
                className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#007982] text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#005f68] hover:shadow-md disabled:opacity-60"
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

            {/* Divider */}
            <div className="mt-8 flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-100" />
              <span className="text-[11px] text-gray-300">
                Phoenix Contact India SSC
              </span>
              <div className="h-px flex-1 bg-gray-100" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
