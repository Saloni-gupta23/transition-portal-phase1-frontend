// components/app-layout/TopBar.tsx

import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Search, Settings } from "lucide-react";
import { PhoenixLogo } from "@/components/PhoenixLogo";
import { ROLE_LABEL } from "@/data/mock";
import type { User } from "@/lib/auth";

interface TopBarProps {
  user: User | null;
  pageLabel: string;
  onLogout: () => void;
}

export function TopBar({ user, pageLabel, onLogout }: TopBarProps) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    // Merge rather than replace, so searching does not clear sscType.
    navigate({
      to: "/projects",
      search: (prev) => ({ ...prev, q: searchQuery.trim() }),
    });
  };

  const roleLabel = user ? (ROLE_LABEL[user.role] ?? user.role) : "";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-card/80 px-4 backdrop-blur md:px-6">
      {/* Mobile logo */}
      <div className="md:hidden">
        <PhoenixLogo />
      </div>

      {/* Page label + search */}
      <div className="hidden flex-1 items-center gap-3 md:flex">
        {pageLabel && (
          <span className="shrink-0 text-sm font-semibold text-foreground">
            {pageLabel}
          </span>
        )}
        <form onSubmit={handleSearch} className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search transitions…"
            className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm outline-none ring-ring/30 focus:border-ring focus:ring-2"
          />
        </form>
      </div>

      {/* Right: role badge + user menu */}
      <div className="ml-auto flex items-center gap-2">
        {/* Role badge */}
        <div className="flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium">
          <span className="hidden text-muted-foreground sm:inline">Role:</span>
          <span className="text-brand-deep">{roleLabel}</span>
        </div>

        {/* User chip */}
        <div className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-hero text-[11px] font-semibold text-brand-foreground">
            {user?.initials}
          </div>
          <div className="hidden text-xs leading-tight sm:block">
            <div className="font-medium">{user?.name}</div>
            <div className="text-muted-foreground">{roleLabel}</div>
          </div>
          <Link
            to="/settings"
            className="ml-1 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Settings"
          >
            <Settings className="h-3.5 w-3.5" />
          </Link>
          <button
            onClick={onLogout}
            className="ml-1 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Logout"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
