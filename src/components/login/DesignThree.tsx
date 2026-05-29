// components/login/DesignThree.tsx
import PhoenixLogoImage from "@/assets/PhoenixLogo.png";
import { useState } from "react";
import { Eye, EyeOff, AlertCircle } from "lucide-react";

interface LoginProps {
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  error: string;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

function IsometricIllustration() {
  return (
    <svg
      viewBox="0 0 380 340"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-[280px]"
    >
      <defs>
        <pattern
          id="grid3"
          width="36"
          height="36"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 36 0 L 0 0 0 36"
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="0.5"
          />
        </pattern>
      </defs>
      <rect width="380" height="340" fill="url(#grid3)" />

      {/* Box 1 — large teal */}
      <g transform="translate(60, 80)">
        <polygon
          points="72,0 144,42 144,126 72,84"
          fill="#007982"
          opacity="0.95"
        />
        <polygon points="0,42 72,0 72,84 0,126" fill="#005f68" opacity="0.95" />
        <polygon
          points="0,42 72,84 144,42 72,0"
          fill="#34a8b2"
          opacity="0.95"
        />
      </g>

      {/* Box 2 — lime small top */}
      <g transform="translate(190, 40)">
        <polygon points="44,0 88,25 88,76 44,50" fill="#96be0d" opacity="0.9" />
        <polygon points="0,25 44,0 44,50 0,76" fill="#7fa50b" opacity="0.9" />
        <polygon points="0,25 44,50 88,25 44,0" fill="#b8d632" opacity="0.9" />
      </g>

      {/* Box 3 — dark teal right */}
      <g transform="translate(210, 155)">
        <polygon
          points="60,0 120,35 120,104 60,70"
          fill="#005f68"
          opacity="0.85"
        />
        <polygon points="0,35 60,0 60,70 0,104" fill="#003d44" opacity="0.85" />
        <polygon
          points="0,35 60,70 120,35 60,0"
          fill="#007982"
          opacity="0.85"
        />
      </g>

      {/* Box 4 — lime accent bottom left */}
      <g transform="translate(50, 210)">
        <polygon
          points="38,0 76,22 76,66 38,44"
          fill="#96be0d"
          opacity="0.75"
        />
        <polygon points="0,22 38,0 38,44 0,66" fill="#7fa50b" opacity="0.75" />
        <polygon points="0,22 38,44 76,22 38,0" fill="#c5e04a" opacity="0.75" />
      </g>

      {/* Connector dots */}
      <circle cx="204" cy="126" r="2.5" fill="rgba(255,255,255,0.25)" />
      <circle cx="270" cy="155" r="2" fill="rgba(150,190,13,0.5)" />
      <line
        x1="204"
        y1="126"
        x2="240"
        y2="155"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1"
        strokeDasharray="3,3"
      />

      {/* Floating squares */}
      <rect
        x="155"
        y="220"
        width="10"
        height="10"
        fill="#96be0d"
        opacity="0.4"
        transform="rotate(20 160 225)"
      />
      <rect
        x="300"
        y="100"
        width="7"
        height="7"
        fill="white"
        opacity="0.2"
        transform="rotate(35 303 103)"
      />

      {/* Bottom rule */}
      <line
        x1="50"
        y1="295"
        x2="180"
        y2="295"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1"
      />
      <line
        x1="50"
        y1="302"
        x2="130"
        y2="302"
        stroke="rgba(255,255,255,0.06)"
        strokeWidth="1"
      />
    </svg>
  );
}

export function DesignThree({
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
      {/* LEFT — 35% — dark panel */}
      <div
        className="relative hidden w-[35%] flex-col overflow-hidden lg:flex"
        style={{ backgroundColor: "#0d1f22" }}
      >
        {/* Logo */}
        <div className="px-8 pt-10">
          <img
            src={PhoenixLogoImage}
            alt="Phoenix Contact"
            className="h-8 w-auto object-contain brightness-0 invert"
          />
        </div>

        {/* Illustration — centered */}
        <div className="flex flex-1 items-center justify-center px-6">
          <IsometricIllustration />
        </div>

        {/* Bottom copy — fresh, concise */}
        <div className="px-8 pb-10">
          <div
            className="mb-2 text-[9px] font-bold uppercase tracking-[0.3em]"
            style={{ color: "#96be0d" }}
          >
            India SSC · 2026
          </div>
          <h2 className="text-xl font-bold leading-snug text-white">
            One platform.
            <br />
            Every transition.
            <br />
            <span style={{ color: "#34a8b2" }}>Always in control.</span>
          </h2>
          <p className="mt-8 text-[10px] text-white/25">
            © Phoenix Contact India · Confidential
          </p>
        </div>
      </div>

      {/* RIGHT — 65% — light form panel */}
      <div className="flex flex-1 items-center justify-center bg-[#f7f8fa] px-8 py-12">
        <div className="w-full max-w-[420px]">
          {/* Mobile logo */}
          <div className="mb-8 lg:hidden">
            <img
              src={PhoenixLogoImage}
              alt="Phoenix Contact"
              className="h-8 w-auto object-contain"
            />
          </div>

          {/* Card */}
          <div className="rounded-2xl bg-white p-9 shadow-[0_2px_40px_rgba(0,0,0,0.08)]">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-gray-400">
              Sign in to access the SSC India transition control center.
            </p>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Work Email
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="name@phoenixcontact.com"
                    className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 pr-10 text-sm text-gray-900 outline-none transition placeholder:text-gray-300 focus:border-[#007982] focus:bg-white focus:ring-2 focus:ring-[#007982]/15"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs">
                    @
                  </span>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 pr-10 text-sm text-gray-900 outline-none transition placeholder:text-gray-300 focus:border-[#007982] focus:bg-white focus:ring-2 focus:ring-[#007982]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {show ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="mt-2 h-11 w-full rounded-xl bg-[#007982] text-sm font-semibold text-white shadow-sm transition hover:bg-[#005f68] disabled:opacity-60"
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </div>

          <p className="mt-5 text-center text-[11px] text-gray-400">
            Internal use only · Phoenix Contact India SSC
          </p>
        </div>
      </div>
    </div>
  );
}
