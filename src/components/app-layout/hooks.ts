// src/components/app-layout/hooks.ts - PURA CODE - SIDEBAR COUNT FIX V2
import { useState, useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { transitionService } from "@/services/transitionService";
import { visibleSSCFilter } from "@/lib/auth";
import type { Role } from "@/lib/auth";
import type { SSCType } from "@/data/mock";
import { getVisibleSSCOptions } from "./constants";

export function usePageLabel(): string {
  const location = useRouterState({ select: (s) => s.location });
  const path = location.pathname;
  if (path === "/projects" || path === "/projects/") return "Dashboard";
  if (path.startsWith("/projects/new")) return "Create Transition";
  if (path.includes("/doi/")) return "Gantt chart";
  if (path.startsWith("/projects/")) return "Project Detail";
  if (path === "/settings") return "Settings";
  return "";
}

export function useSscCounts(role?: Role): Record<SSCType, number> {
  const [counts, setCounts] = useState<Record<SSCType, number>>({ TSSC: 0, CSSC: 0, ITSSC: 0 });
  const visibleFilter = visibleSSCFilter(role);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        // Server-side counts (Hold and Cancelled excluded), already scoped
        // to what this user can see.
        const res = await transitionService.getCounts();
        const next: Record<SSCType, number> = {
          TSSC: res.TSSC,
          CSSC: res.CSSC,
          ITSSC: res.ITSSC,
        };
        if (!cancelled) setCounts(next);
      } catch (e) { console.error("Failed to load SSC counts", e); }
    };
    load();
    return () => { cancelled = true; };
  }, [visibleFilter]);

  return counts;
}