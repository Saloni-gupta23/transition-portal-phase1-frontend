// components/app-layout/Sidebar.tsx

import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { PhoenixLogo } from "@/components/PhoenixLogo";
import type { SSCType } from "@/data/mock";
import type { Role } from "@/lib/auth";
import { getScopedSSC, useAuth } from "@/lib/auth";
import { NAV, getSSCIcon } from "./constants";
import { useSscCounts } from "./hooks";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  role?: Role;
  path: string;
  currentSSC?: SSCType;
  sscOptions: SSCType[];
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  role,
  path,
  currentSSC,
  sscOptions,
}: SidebarProps) {
  const { user } = useAuth();
  const sscCounts = useSscCounts(role);

  // --- SCOPED VIEWER: Neeraj=ITSSC, Lena=TSSC, Ashutosh=CSSC ---
  const scopedSSC = getScopedSSC(user);
  // Agar scoped hai toh sirf wahi ek SSC dikhao, nahi toh sab dikhao
  const visibleSscOptions = scopedSSC
    ? sscOptions.filter((o) => o === scopedSSC)
    : sscOptions;

  const items = NAV.filter((n) => !n.roles || (role && n.roles.includes(role)));

  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-card transition-all duration-200 md:flex ${
        collapsed ? "w-16" : "w-64"
      }`}
    >
      {/* Logo + collapse toggle */}
      <div className="flex h-16 items-center justify-between px-4">
        {!collapsed && <PhoenixLogo />}
        <button
          onClick={onToggleCollapse}
          className="ml-auto rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Toggle sidebar"
        >
          {collapsed ? (
            <ChevronsRight className="h-4 w-4" />
          ) : (
            <ChevronsLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto px-2 py-2">
        {items.map((it, idx) => {
          const isDashboard = idx === 0;
          const isSettings = it.to === "/settings";
          const active = isSettings
            ? path === "/settings"
            : it.to === "/projects"
              ? path === "/projects" && !currentSSC
              : path === it.to || path.startsWith(it.to);
          const Icon = it.icon;

          return (
            <div key={it.to}>
              {it.dividerBefore && (
                <div
                  className={`my-2 border-t border-border ${collapsed ? "mx-2" : ""}`}
                />
              )}
              <Link
                to={it.to}
                search={it.to === "/projects" ? {} : undefined}
                className={`mb-0.5 flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand-soft text-brand-deep"
                    : "text-foreground/70 hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? "text-brand" : ""}`}
                />
                {!collapsed && <span className="truncate">{it.label}</span>}
              </Link>

              {/* SSC section — expanded */}
              {isDashboard && !collapsed && (
                <SSCSection
                  sscOptions={visibleSscOptions}
                  sscCounts={sscCounts}
                  path={path}
                  currentSSC={currentSSC}
                />
              )}

              {/* SSC section — collapsed (icons only) */}
              {isDashboard && collapsed && (
                <SSCSectionCollapsed
                  sscOptions={visibleSscOptions}
                  path={path}
                  currentSSC={currentSSC}
                />
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="border-t border-border p-3 text-xs text-muted-foreground">
          <div className="font-medium text-foreground">v1.0 · India SSC</div>
          <div>© Phoenix Contact</div>
        </div>
      )}
    </aside>
  );
}

// ── SSC sub-sections ─────────────────────────────────────────────────────────

function SSCSection({
  sscOptions,
  sscCounts,
  path,
  currentSSC,
}: {
  sscOptions: SSCType[];
  sscCounts: Record<SSCType, number>;
  path: string;
  currentSSC?: SSCType;
}) {
  return (
    <div className="mb-1 mt-3 border-t border-border pt-3">
      <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Service Centers
      </div>
      <div className="space-y-1">
        {sscOptions.map((option) => {
          const Icon = getSSCIcon(option);
          const active = path === "/projects" && currentSSC === option;
          return (
            <Link
              key={option}
              to="/projects"
              search={{ sscType: option }}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-brand-soft text-brand-deep"
                  : "text-foreground/80 hover:bg-muted hover:text-foreground"
              }`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-md ${
                  active ? "bg-white/70" : "bg-muted/70"
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="flex-1 font-medium">{option}</span>
              <span
                className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-[11px] font-semibold ${
                  active ? "bg-brand text-white" : "bg-muted text-foreground/70"
                }`}
              >
                {sscCounts[option]}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function SSCSectionCollapsed({
  sscOptions,
  path,
  currentSSC,
}: {
  sscOptions: SSCType[];
  path: string;
  currentSSC?: SSCType;
}) {
  return (
    <div className="mt-2 space-y-1">
      {sscOptions.map((option) => {
        const Icon = getSSCIcon(option);
        const active = path === "/projects" && currentSSC === option;
        return (
          <Link
            key={option}
            to="/projects"
            search={{ sscType: option }}
            className={`flex items-center justify-center rounded-md p-2 transition-colors ${
              active
                ? "bg-brand-soft text-brand-deep"
                : "text-foreground/70 hover:bg-muted"
            }`}
            title={option}
          >
            <Icon className="h-4 w-4" />
          </Link>
        );
      })}
    </div>
  );
}