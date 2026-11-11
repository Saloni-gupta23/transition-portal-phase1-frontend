// // components/app-layout/AppLayout.tsx
// import { Link, useRouterState } from "@tanstack/react-router";
// import { useMemo, useState, useEffect, type ReactNode } from "react";
// import {
//   LayoutDashboard,
//   Plus,
//   ChevronsLeft,
//   ChevronsRight,
//   LogOut,
//   Wrench,
//   Monitor,
//   Users,
//   Settings,
//   Search,
//   PauseCircle,
//   XCircle,
// } from "lucide-react";
// import { PhoenixLogo } from "../PhoenixLogo";
// import { useAuth, visibleSSCFilter } from "@/lib/auth";
// import { ROLE_LABEL, type SSCType } from "@/data/mock";
// import type { Role } from "@/lib/auth";
// import { transitionService } from "@/services/transitionService";
// import { useNavigate } from "@tanstack/react-router";
// import { APP_VERSION, APP_NAME } from "../version/version";

// interface NavItem {
//   to: string;
//   label: string;
//   icon: typeof LayoutDashboard;
//   roles?: Role[];
//   dividerBefore?: boolean;
// }

// const NAV: NavItem[] = [
//   { to: "/projects", label: "Dashboard", icon: LayoutDashboard },
//   {
//     to: "/projects/new",
//     label: "Create Transition",
//     icon: Plus,
//     roles: ["TRANSITION_OWNER", "TSSC_LEAD", "ITSSC_LEAD", "CSSC_LEAD"],
//     dividerBefore: true,
//   },
//   {
//     to: "/projects/on-hold",
//     label: "On Hold Transitions",
//     icon: PauseCircle,
//     roles: [
//       "TRANSITION_OWNER",
//       "SSC_HEAD",
//       "TSSC_LEAD",
//       "ITSSC_LEAD",
//       "CSSC_LEAD",
//       "GLOBAL_BOARD",
//       "VIEWER",
//     ],
//     dividerBefore: true,
//   },
//   {
//     to: "/projects/cancelled",
//     label: "Cancelled Transitions",
//     icon: XCircle,
//     roles: [
//       "TRANSITION_OWNER",
//       "SSC_HEAD",
//       "TSSC_LEAD",
//       "ITSSC_LEAD",
//       "CSSC_LEAD",
//       "GLOBAL_BOARD",
//       "VIEWER",
//     ],
//   },
//   { to: "/settings", label: "Settings", icon: Settings, dividerBefore: true },
// ];

// function getVisibleSSCOptions(role?: Role): SSCType[] {
//   if (role === "TSSC_LEAD") return ["TSSC"];
//   if (role === "CSSC_LEAD") return ["CSSC"];
//   if (role === "ITSSC_LEAD") return ["ITSSC"];
//   return ["TSSC", "CSSC", "ITSSC"];
// }

// function getSSCMeta(option: SSCType) {
//   if (option === "TSSC") return { icon: Wrench };
//   if (option === "ITSSC") return { icon: Monitor };
//   return { icon: Users };
// }

// function usePageLabel() {
//   const location = useRouterState({ select: (s) => s.location });
//   const path = location.pathname;
//   if (path === "/projects" || path === "/projects/") return "Dashboard";
//   if (path === "/projects/on-hold") return "On Hold Transitions";
//   if (path.startsWith("/projects/new")) return "Create Transition";
//   if (path.includes("/doi/")) return "Gantt chart";
//   if (path.includes("/update")) return "Update Transition";
//   if (path.startsWith("/projects/")) return "Project Detail";
//   if (path === "/settings") return "Settings";
//   return "";
// }

// export function AppLayout({ children }: { children: ReactNode }) {
//   const { user, logout } = useAuth();
//   const navigate = useNavigate();
//   const location = useRouterState({ select: (s) => s.location });
//   const path = location.pathname;
//   const currentSSC = (location.search as { sscType?: SSCType }).sscType;
//   const [collapsed, setCollapsed] = useState(false);
//   const [sscCounts, setSscCounts] = useState<Record<SSCType, number>>({
//     TSSC: 0,
//     CSSC: 0,
//     ITSSC: 0,
//   });
//   const [onHoldCount, setOnHoldCount] = useState(0);
//   const [searchQuery, setSearchQuery] = useState("");
//   const pageLabel = usePageLabel();

//   const sscOptions = useMemo(
//     () => getVisibleSSCOptions(user?.role),
//     [user?.role]
//   );
//   const visibleFilter = visibleSSCFilter(user?.role);

//   useEffect(() => {
//     const loadCounts = async () => {
//       try {
//         const allTypes: SSCType[] =
//           visibleFilter === "ALL"
//             ? ["TSSC", "CSSC", "ITSSC"]
//             : [visibleFilter as SSCType];
//         const counts: Record<SSCType, number> = { TSSC: 0, CSSC: 0, ITSSC: 0 };
//         await Promise.all(
//           allTypes.map(async (type) => {
//             const data = await transitionService.getAll({ ssc_type: type });
//             counts[type] = data.filter(
//               (t) => t.overall_status !== "Hold"
//             ).length;
//           })
//         );
//         setSscCounts(counts);
//         try {
//           const onHold = await transitionService.getAll({ status: "Hold" });
//           setOnHoldCount(onHold.length);
//         } catch {}
//       } catch (e) {
//         console.error("Failed to load SSC counts", e);
//       }
//     };
//     loadCounts();
//   }, [visibleFilter]);

//   const items = NAV.filter(
//     (n) => !n.roles || (user && n.roles.includes(user.role))
//   );

//   const handleLogout = async () => {
//     await logout();
//     window.location.href = "/login";
//   };

//   const handleSearch = (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!searchQuery.trim()) return;
//     navigate({ to: "/projects", search: { q: searchQuery.trim() } as any });
//   };

//   return (
//     <div className="flex h-screen w-full overflow-hidden bg-background">
//       {/* Sidebar */}
//       <aside
//         className={`hidden h-screen shrink-0 flex-col border-r border-border bg-card transition-all duration-200 md:flex ${collapsed ? "w-16" : "w-64"}`}
//       >
//         <div className="flex h-16 items-center justify-between px-4">
//           {!collapsed && <PhoenixLogo />}
//           <button
//             onClick={() => setCollapsed((c) => !c)}
//             className="ml-auto rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
//             aria-label="Toggle sidebar"
//           >
//             {collapsed ? (
//               <ChevronsRight className="h-4 w-4" />
//             ) : (
//               <ChevronsLeft className="h-4 w-4" />
//             )}
//           </button>
//         </div>

//         <nav className="flex-1 overflow-y-auto px-2 py-2">
//           {items.map((it, idx) => {
//             const isSettings = it.to === "/settings";
//             const active = isSettings
//               ? path === "/settings"
//               : it.to === "/projects"
//                 ? path === "/projects" && !currentSSC
//                 : path === it.to || path.startsWith(it.to);
//             const Icon = it.icon;
//             const isDashboard = idx === 0;

//             return (
//               <div key={it.to}>
//                 {it.dividerBefore && (
//                   <div
//                     className={`my-2 border-t border-border ${collapsed ? "mx-2" : ""}`}
//                   />
//                 )}
//                 <Link
//                   to={it.to}
//                   search={it.to === "/projects" ? {} : undefined}
//                   className={`mb-0.5 flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${active ? "bg-brand-soft text-brand-deep" : "text-foreground/70 hover:bg-muted hover:text-foreground"}`}
//                 >
//                   <Icon
//                     className={`h-4 w-4 shrink-0 ${active ? "text-brand" : ""}`}
//                   />
//                   {!collapsed && (
//                     <span className="flex-1 truncate">{it.label}</span>
//                   )}
//                   {!collapsed &&
//                     it.to === "/projects/on-hold" &&
//                     onHoldCount > 0 && (
//                       <span
//                         className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${active ? "bg-brand text-white" : "bg-rag-amber/20 text-rag-amber"}`}
//                       >
//                         {onHoldCount}
//                       </span>
//                     )}
//                 </Link>

//                 {/* SSC sub-section — expanded */}
//                 {isDashboard && !collapsed && (
//                   <div className="mb-1 mt-3 border-t border-border pt-3">
//                     <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
//                       Service Centers
//                     </div>
//                     <div className="space-y-1">
//                       {sscOptions.map((option) => {
//                         const meta = getSSCMeta(option);
//                         const OptionIcon = meta.icon;
//                         const optionActive =
//                           path === "/projects" && currentSSC === option;
//                         return (
//                           <Link
//                             key={option}
//                             to="/projects"
//                             search={{ sscType: option }}
//                             className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${optionActive ? "bg-brand-soft text-brand-deep" : "text-foreground/80 hover:bg-muted hover:text-foreground"}`}
//                           >
//                             <span
//                               className={`flex h-8 w-8 items-center justify-center rounded-md ${optionActive ? "bg-white/70" : "bg-muted/70"}`}
//                             >
//                               <OptionIcon className="h-4 w-4" />
//                             </span>
//                             <span className="flex-1 font-medium">{option}</span>
//                             <span
//                               className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-[11px] font-semibold ${optionActive ? "bg-brand text-white" : "bg-muted text-foreground/70"}`}
//                             >
//                               {sscCounts[option]}
//                             </span>
//                           </Link>
//                         );
//                       })}
//                     </div>
//                   </div>
//                 )}

//                 {/* SSC sub-section — collapsed */}
//                 {isDashboard && collapsed && (
//                   <div className="mt-2 space-y-1">
//                     {sscOptions.map((option) => {
//                       const meta = getSSCMeta(option);
//                       const OptionIcon = meta.icon;
//                       const optionActive =
//                         path === "/projects" && currentSSC === option;
//                       return (
//                         <Link
//                           key={option}
//                           to="/projects"
//                           search={{ sscType: option }}
//                           className={`flex items-center justify-center rounded-md p-2 transition-colors ${optionActive ? "bg-brand-soft text-brand-deep" : "text-foreground/70 hover:bg-muted"}`}
//                           title={option}
//                         >
//                           <OptionIcon className="h-4 w-4" />
//                         </Link>
//                       );
//                     })}
//                   </div>
//                 )}
//               </div>
//             );
//           })}
//         </nav>

//         {!collapsed && (
//           <div className="border-t border-border p-3 text-xs text-muted-foreground">
//             <div className="font-medium text-foreground">
//               v{APP_VERSION} · {APP_NAME}
//             </div>
//             <div>© Phoenix Contact</div>
//           </div>
//         )}
//       </aside>

//       {/* Main column */}
//       <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
//         <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-card/80 px-4 backdrop-blur md:px-6">
//           <div className="md:hidden">
//             <PhoenixLogo />
//           </div>
//           <div className="hidden flex-1 items-center gap-3 md:flex">
//             {pageLabel && (
//               <span className="shrink-0 text-sm font-semibold text-foreground">
//                 {pageLabel}
//               </span>
//             )}
//             <form onSubmit={handleSearch} className="relative max-w-md flex-1">
//               <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
//               <input
//                 value={searchQuery}
//                 onChange={(e) => setSearchQuery(e.target.value)}
//                 placeholder="Search transitions…"
//                 className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm outline-none ring-ring/30 focus:border-ring focus:ring-2"
//               />
//             </form>
//           </div>
//           <div className="ml-auto flex items-center gap-2">
//             <div className="flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium">
//               <span className="hidden sm:inline text-muted-foreground">
//                 Role:
//               </span>
//               <span className="text-brand-deep">
//                 {user ? (ROLE_LABEL[user.role] ?? user.role) : ""}
//               </span>
//             </div>
//             <div className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1">
//               <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-hero text-[11px] font-semibold text-brand-foreground">
//                 {user?.initials}
//               </div>
//               <div className="hidden text-xs leading-tight sm:block">
//                 <div className="font-medium">{user?.name}</div>
//                 <div className="text-muted-foreground">
//                   {user ? (ROLE_LABEL[user.role] ?? user.role) : ""}
//                 </div>
//               </div>
//               <Link
//                 to="/settings"
//                 className="ml-1 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
//                 aria-label="Settings"
//               >
//                 <Settings className="h-3.5 w-3.5" />
//               </Link>
//               <button
//                 onClick={handleLogout}
//                 className="ml-1 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
//                 aria-label="Logout"
//               >
//                 <LogOut className="h-3.5 w-3.5" />
//               </button>
//             </div>
//           </div>
//         </header>

//         <main className="flex-1 overflow-y-auto px-4 py-6 animate-fade-in md:px-8 md:py-8">
//           {children}
//         </main>
//       </div>
//     </div>
//   );
// }

// export function PageHeader({
//   title,
//   subtitle,
//   actions,
// }: {
//   title: string;
//   subtitle?: string;
//   actions?: ReactNode;
// }) {
//   return (
//     <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
//       <div>
//         <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
//           {title}
//         </h1>
//         {subtitle && (
//           <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
//         )}
//       </div>
//       {actions && (
//         <div className="flex flex-wrap items-center gap-2">{actions}</div>
//       )}
//     </div>
//   );
// }

//! 2.0 (this one is for counting properly)

// components/app-layout/AppLayout.tsx
// Only change: removed the .filter(t => t.overall_status !== "Hold") from loadCounts
// so Hold transitions are now included in the sidebar SSC counts

import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useMemo, useState, useEffect, useRef, type ReactNode } from "react";
import {
  LayoutDashboard,
  Plus,
  ChevronsLeft,
  ChevronsRight,
  LogOut,
  Wrench,
  Monitor,
  Users,
  Settings,
  Search,
  PauseCircle,
  XCircle,
  Menu,
  X,
} from "lucide-react";
import { PhoenixLogo } from "../PhoenixLogo";
import { useAuth, visibleSSCFilter } from "@/lib/auth";
import { ROLE_LABEL, type SSCType } from "@/data/mock";
import type { Role } from "@/lib/auth";
import {
  TRANSITIONS_CHANGED_EVENT,
  transitionService,
} from "@/services/transitionService";
import { APP_VERSION, APP_NAME } from "../version/version";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: Role[];
  dividerBefore?: boolean;
}

const NAV: NavItem[] = [
  { to: "/projects", label: "Dashboard", icon: LayoutDashboard },
  {
    to: "/projects/new",
    label: "Create Transition",
    icon: Plus,
    roles: ["TRANSITION_OWNER", "TSSC_LEAD", "ITSSC_LEAD", "CSSC_LEAD"],
    dividerBefore: true,
  },
  {
    to: "/projects/on-hold",
    label: "Paused Transitions",
    icon: PauseCircle,
    roles: [
      "TRANSITION_OWNER",
      "TRANSITION_SUPPORT",
      "SSC_HEAD",
      "TSSC_LEAD",
      "ITSSC_LEAD",
      "CSSC_LEAD",
      "GLOBAL_BOARD",
      "VIEWER",
    ],
    dividerBefore: true,
  },
  {
    to: "/projects/cancelled",
    label: "Cancelled Transitions",
    icon: XCircle,
    roles: [
      "TRANSITION_OWNER",
      "TRANSITION_SUPPORT",
      "SSC_HEAD",
      "TSSC_LEAD",
      "ITSSC_LEAD",
      "CSSC_LEAD",
      "GLOBAL_BOARD",
      "VIEWER",
    ],
  },
  { to: "/settings", label: "Settings", icon: Settings, dividerBefore: true },
];

function getVisibleSSCOptions(role?: Role): SSCType[] {
  if (role === "TSSC_LEAD") return ["TSSC"];
  if (role === "CSSC_LEAD") return ["CSSC"];
  if (role === "ITSSC_LEAD") return ["ITSSC"];
  return ["TSSC", "CSSC", "ITSSC"];
}

function getSSCMeta(option: SSCType) {
  if (option === "TSSC") return { icon: Wrench };
  if (option === "ITSSC") return { icon: Monitor };
  return { icon: Users };
}

function usePageLabel() {
  const location = useRouterState({ select: (s) => s.location });
  const path = location.pathname;
  if (path === "/projects" || path === "/projects/") return "Dashboard";
  if (path === "/projects/on-hold") return "Paused Transitions";
  if (path === "/projects/cancelled") return "Cancelled Transitions";
  if (path.startsWith("/projects/new")) return "Create Transition";
  if (path.includes("/doi/")) return "Gantt chart";
  if (path.includes("/update")) return "Update Transition";
  if (path.startsWith("/projects/")) return "Project Detail";
  if (path === "/settings") return "Settings";
  return "";
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useRouterState({ select: (s) => s.location });
  const path = location.pathname;
  const isProjectsDashboard = path === "/projects" || path === "/projects/";
  const currentSSC = (location.search as { sscType?: SSCType }).sscType;
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sscCounts, setSscCounts] = useState<Record<SSCType, number>>({
    TSSC: 0,
    CSSC: 0,
    ITSSC: 0,
  });
  const isViewer = user?.role === "VIEWER";
  const [onHoldCount, setOnHoldCount] = useState(0);
  const [cancelledCount, setCancelledCount] = useState(0);
  const countRequestSeq = useRef(0);
  const [searchQuery, setSearchQuery] = useState("");
  const pageLabel = usePageLabel();
  const sscOptions = useMemo(
    () => getVisibleSSCOptions(user?.role),
    [user?.role],
  );
  const visibleFilter = visibleSSCFilter(user?.role);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileSidebarOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileSidebarOpen]);

  // One request, counted client-side. This used to issue five (three per-SSC
  // plus Hold plus Cancelled) on every mount, duplicating what the dashboard
  // had already fetched, with two empty catch blocks swallowing the errors.
  useEffect(() => {
    // While a forced password reset is pending the API answers 403, which used
    // to leave the counters at 0 after the reset; load once it clears.
    if (user?.mustResetPassword) return;
    let cancelled = false;

    const loadCounts = async () => {
      const requestSeq = ++countRequestSeq.current;
      try {
        const [all, onHold, cancelledTransitions] = await Promise.all([
          transitionService.getAll(),
          transitionService.getAll({ status: "Hold" }),
          transitionService.getAll({ status: "Cancelled" }),
        ]);
        if (cancelled || requestSeq !== countRequestSeq.current) return;

        const next: Record<SSCType, number> = { TSSC: 0, CSSC: 0, ITSSC: 0 };

        for (const t of all) {
          // Paused/cancelled transitions have their own counters.
          if (t.overall_status === "Hold" || t.overall_status === "Cancelled")
            continue;
          const ssc = t.ssc_type as SSCType;
          if (ssc in next) next[ssc] += 1;
        }

        // A scoped lead only ever receives their own SSC from the API, so the
        // other buckets stay at zero without extra filtering here.
        setSscCounts(next);
        setOnHoldCount(onHold.length);
        setCancelledCount(cancelledTransitions.length);
      } catch (e) {
        console.error("Failed to load SSC counts", e);
      }
    };

    const handleTransitionsChanged = (event: Event) => {
      if (event instanceof CustomEvent) {
        const detail = event.detail as
          { previousStatus?: string; status?: string } | undefined;
        if (detail?.previousStatus && detail.status) {
          countRequestSeq.current += 1;
          if (detail.previousStatus !== "Hold" && detail.status === "Hold") {
            setOnHoldCount((count) => count + 1);
          } else if (
            detail.previousStatus === "Hold" &&
            detail.status !== "Hold"
          ) {
            setOnHoldCount((count) => Math.max(0, count - 1));
          }
          if (
            detail.previousStatus !== "Cancelled" &&
            detail.status === "Cancelled"
          ) {
            setCancelledCount((count) => count + 1);
          } else if (
            detail.previousStatus === "Cancelled" &&
            detail.status !== "Cancelled"
          ) {
            setCancelledCount((count) => Math.max(0, count - 1));
          }
        }
      }
      void loadCounts();
    };

    loadCounts();
    window.addEventListener(
      TRANSITIONS_CHANGED_EVENT,
      handleTransitionsChanged,
    );
    return () => {
      cancelled = true;
      window.removeEventListener(
        TRANSITIONS_CHANGED_EVENT,
        handleTransitionsChanged,
      );
    };
  }, [visibleFilter, user?.mustResetPassword]);

  const items = NAV.filter(
    (n) =>
      (!n.roles || (user && n.roles.includes(user.role))) &&
      !(
        isViewer &&
        (n.to === "/projects/on-hold" || n.to === "/projects/cancelled")
      ),
  );
  const totalCount = sscOptions.reduce((sum, o) => sum + sscCounts[o], 0);
  const sidebarCollapsed = collapsed && !mobileSidebarOpen;

  const handleLogout = async () => {
    await logout();
    window.location.href = "/login";
  };

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (!searchQuery.trim()) return;
    navigate({
      to: "/projects",
      search: (prev) => ({ ...prev, q: searchQuery.trim() }),
    });
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {mobileSidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close navigation menu"
        />
      )}
      {/* Sidebar */}
      <aside
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col border-r border-border bg-card transition-all duration-200 md:sticky md:top-0 md:z-auto md:translate-x-0 md:visible ${mobileSidebarOpen ? "translate-x-0 visible" : "-translate-x-full invisible"} ${collapsed ? "md:w-16" : "md:w-64"}`}
      >
        <div className="flex h-16 items-center justify-between px-4">
          {!sidebarCollapsed && <PhoenixLogo />}
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="ml-auto rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="ml-auto hidden rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground md:block"
            aria-label="Toggle sidebar"
          >
            {collapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <ChevronsLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-2 py-2"
          onClick={() => setMobileSidebarOpen(false)}
        >
          {items.map((it, idx) => {
            const isSettings = it.to === "/settings";
            const isOnHold = it.to === "/projects/on-hold";
            const isCancelled = it.to === "/projects/cancelled";
            const active = isSettings
              ? path === "/settings"
              : it.to === "/projects"
                ? path === "/projects" && !currentSSC
                : path === it.to || path.startsWith(it.to);
            const Icon = it.icon;
            const isDashboard = idx === 0;

            return (
              <div key={it.to}>
                {it.dividerBefore && (
                  <div
                    className={`my-2 border-t border-border ${sidebarCollapsed ? "mx-2" : ""}`}
                  />
                )}
                <Link
                  to={it.to}
                  className={`mb-0.5 flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${active ? "bg-brand-soft text-brand-deep" : "text-foreground/70 hover:bg-muted hover:text-foreground"}`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? "text-brand" : ""}`}
                  />
                  {!sidebarCollapsed && (
                    <span className="flex-1 truncate">{it.label}</span>
                  )}

                  {/* Dashboard total badge */}
                  {!sidebarCollapsed && isDashboard && (
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${active ? "bg-brand text-white" : "bg-muted text-foreground/70"}`}
                    >
                      {totalCount}
                    </span>
                  )}

                  {/* On Hold badge */}
                  {!sidebarCollapsed && isOnHold && onHoldCount > 0 && (
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${active ? "bg-brand text-white" : "bg-rag-amber/20 text-rag-amber"}`}
                    >
                      {onHoldCount}
                    </span>
                  )}

                  {/* Cancelled badge */}
                  {!sidebarCollapsed && isCancelled && cancelledCount > 0 && (
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${active ? "bg-brand text-white" : "bg-red-100 text-red-500"}`}
                    >
                      {cancelledCount}
                    </span>
                  )}
                </Link>

                {/* SSC sub-section — expanded */}
                {isDashboard && !sidebarCollapsed && (
                  <div className="mb-1 mt-3 border-t border-border pt-3">
                    <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      Service Centers
                    </div>
                    <div className="space-y-1">
                      {sscOptions.map((option) => {
                        const meta = getSSCMeta(option);
                        const OptionIcon = meta.icon;
                        const optionActive =
                          path === "/projects" && currentSSC === option;
                        return (
                          <Link
                            key={option}
                            to="/projects"
                            search={{ sscType: option }}
                            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${optionActive ? "bg-brand-soft text-brand-deep" : "text-foreground/80 hover:bg-muted hover:text-foreground"}`}
                          >
                            <span
                              className={`flex h-8 w-8 items-center justify-center rounded-md ${optionActive ? "bg-white/70" : "bg-muted/70"}`}
                            >
                              <OptionIcon className="h-4 w-4" />
                            </span>
                            <span className="flex-1 font-medium">{option}</span>
                            <span
                              className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-[11px] font-semibold ${optionActive ? "bg-brand text-white" : "bg-muted text-foreground/70"}`}
                            >
                              {sscCounts[option]}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* SSC sub-section — collapsed */}
                {isDashboard && sidebarCollapsed && (
                  <div className="mt-2 space-y-1">
                    {sscOptions.map((option) => {
                      const meta = getSSCMeta(option);
                      const OptionIcon = meta.icon;
                      const optionActive =
                        path === "/projects" && currentSSC === option;
                      return (
                        <Link
                          key={option}
                          to="/projects"
                          search={{ sscType: option }}
                          className={`flex items-center justify-center rounded-md p-2 transition-colors ${optionActive ? "bg-brand-soft text-brand-deep" : "text-foreground/70 hover:bg-muted"}`}
                          title={option}
                        >
                          <OptionIcon className="h-4 w-4" />
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="border-t border-border p-3 text-xs text-muted-foreground">
            <div className="font-medium text-foreground">
              v{APP_VERSION} · {APP_NAME}
            </div>
            <div>© Phoenix Contact</div>
          </div>
        )}
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-card/80 px-4 backdrop-blur md:px-6">
          <div className="flex items-center md:hidden">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen((open) => !open)}
              className="mr-2 rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={
                mobileSidebarOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              aria-expanded={mobileSidebarOpen}
              aria-controls="app-sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <PhoenixLogo />
          </div>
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
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search transitions…"
                className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm outline-none ring-ring/30 focus:border-ring focus:ring-2"
              />
            </form>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium">
              <span className="hidden sm:inline text-muted-foreground">
                Role:
              </span>
              <span className="text-brand-deep">
                {user ? (ROLE_LABEL[user.role] ?? user.role) : ""}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-hero text-[11px] font-semibold text-brand-foreground">
                {user?.initials}
              </div>
              <div className="hidden text-xs leading-tight sm:block">
                <div className="font-medium">{user?.name}</div>
                <div className="text-muted-foreground">
                  {user ? (ROLE_LABEL[user.role] ?? user.role) : ""}
                </div>
              </div>
              <Link
                to="/settings"
                className="ml-1 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Settings"
              >
                <Settings className="h-3.5 w-3.5" />
              </Link>
              <button
                onClick={handleLogout}
                className="ml-1 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Logout"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </header>
        <main
          className={`flex-1 px-4 py-6 animate-fade-in md:px-8 md:py-8 ${
            isProjectsDashboard ? "min-h-0 overflow-hidden" : "overflow-y-auto"
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}
