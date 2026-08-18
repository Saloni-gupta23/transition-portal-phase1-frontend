// components/app-layout/hooks.ts

import { useState, useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { transitionService } from "@/services/transitionService";
import { visibleSSCFilter } from "@/lib/auth";
import type { Role } from "@/lib/auth";
import type { SSCType } from "@/data/mock";
import { getVisibleSSCOptions } from "./constants";

/** Maps the current route path to a human-readable page label */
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

/** Loads live transition counts per SSC type from the API */
export function useSscCounts(role?: Role): Record<SSCType, number> {
  const [counts, setCounts] = useState<Record<SSCType, number>>({
    TSSC: 0,
    CSSC: 0,
    ITSSC: 0,
  });

  const visibleFilter = visibleSSCFilter(role);

  useEffect(() => {
    const load = async () => {
      try {
        const allTypes: SSCType[] =
          visibleFilter === "ALL"
            ? ["TSSC", "CSSC", "ITSSC"]
            : [visibleFilter as SSCType];

        const next: Record<SSCType, number> = { TSSC: 0, CSSC: 0, ITSSC: 0 };
        await Promise.all(
          allTypes.map(async (type) => {
            const data = await transitionService.getAll({ ssc_type: type });
            next[type] = data.length;
          }),
        );
        setCounts(next);
      } catch (e) {
        console.error("Failed to load SSC counts", e);
      }
    };
    load();
  }, [visibleFilter]);

  return counts;
}
