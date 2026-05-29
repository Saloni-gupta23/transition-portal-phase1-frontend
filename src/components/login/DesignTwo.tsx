// components/login/DesignTwo.tsx
// Inspired by screenshot 1 — centered card, Phoenix logo top navbar,
// System ID style, green CTA button, footer copyright
import PhoenixLogoImage from "@/assets/PhoenixLogo.png";
import { useState } from "react";
import { AlertCircle } from "lucide-react";

interface LoginProps {
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  error: string;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function DesignTwo({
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
    <div className="flex min-h-screen flex-col bg-[#f5f5f5]">
      {/* Top navbar */}
      <header className="flex items-center justify-between border-b border-gray-200 bg-white px-8 py-3 shadow-sm">
        <img
          src={PhoenixLogoImage}
          alt="Phoenix Contact"
          className="h-8 w-auto object-contain"
        />
        <div className="flex items-center gap-6">
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-500">
            SSC Transition Portal
          </span>
          <span className="rounded-full bg-[#007982] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white shadow">
            Login
          </span>
        </div>
      </header>

      {/* Centered card */}
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-[0_4px_32px_rgba(0,0,0,0.10)]">
          {/* Card top accent */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#007982] to-[#96be0d]" />

          <div className="px-8 py-8">
            <h2 className="mb-1 text-center text-xl font-bold text-gray-800">
              Login to Your Account
            </h2>
            <p className="mb-6 text-center text-xs text-gray-400">
              Enter your work email &amp; password to login
            </p>

            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600">
                  Work Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@phoenixcontact.com"
                  className="h-10 w-full rounded-lg border border-gray-200 bg-[#f0f7ff] px-3 text-sm outline-none transition focus:border-[#007982] focus:ring-2 focus:ring-[#007982]/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="h-10 w-full rounded-lg border border-gray-200 bg-[#f0f7ff] px-3 pr-10 text-sm outline-none transition focus:border-[#007982] focus:ring-2 focus:ring-[#007982]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#007982] font-medium"
                  >
                    {show ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="mt-2 h-11 w-full rounded-lg bg-[#007982] text-sm font-bold uppercase tracking-wider text-white shadow transition hover:bg-[#005f68] disabled:opacity-60"
              >
                {loading ? "Logging in…" : "Login"}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-gray-400">
              Internal use only ·{" "}
              <span className="font-semibold text-[#96be0d]">
                Phoenix Contact India SSC
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-gray-50 py-4 text-center">
        <p className="text-xs text-gray-500">
          © Copyright{" "}
          <span className="font-bold text-gray-700">PhoenixContact</span>. All
          Rights Reserved
        </p>
        <p className="mt-0.5 text-xs text-gray-400">
          Designed by{" "}
          <span className="font-semibold text-[#96be0d]">PhoenixContact</span>
        </p>
      </footer>
    </div>
  );
}
