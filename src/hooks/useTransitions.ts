// hooks/useTransitions.ts
import { useState, useEffect, useCallback, useMemo } from "react";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import type { SSCType } from "@/data/mock";
import type { SortOption } from "@/components/projects/ProjectsToolbar";

export function mapTransition(t: ApiTransition) {
  return {
    id: String(t.id),
    apiId: t.id,
    unit: t.unit ?? "",
    vertical: t.vertical ?? "",
    serviceArea: t.service_area ?? "",
    jobPosition: t.job_position ?? "",
    sscType: (t.ssc_type as SSCType) ?? "TSSC",
    requiredFTE: t.required_fte ?? 0,
    capacityType: (t.capacity_type ?? "") as any,
    overallStatus: (t.overall_status ?? "Yet to Start") as any,
    currentDOI: t.current_doi ?? 1,
    rag: (t.rag_status ?? "Green") as any,
    plannedStart: t.planned_start_date ?? "",
    plannedEnd: t.planned_end_date ?? "",
    cutoverDate: "",
    hypercareStart: "",
    hypercareEnd: "",
    ownerId: "",
    supportId: "",
    responsibleSSC: t.owner_name ?? "",
    responsibleHQ: t.responsible_hq_name ?? "",
    lastUpdated: t.updated_at ?? "",
    workPackages: [],
    results: t.results_text ? t.results_text.split("\n").filter(Boolean) : [],
    nextSteps: t.next_steps_text
      ? t.next_steps_text.split("\n").filter(Boolean)
      : [],
    criticalPoints: t.critical_points_text
      ? t.critical_points_text.split("\n").filter(Boolean)
      : [],
  };
}

function safeDate(val: string | null | undefined): number {
  if (!val) return 0;
  return new Date(val).getTime() || 0;
}

function sortTransitions(
  list: ApiTransition[],
  sort: SortOption
): ApiTransition[] {
  const arr = [...list];
  switch (sort) {
    case "newest_first":
      return arr.sort(
        (a, b) => safeDate(b.created_at) - safeDate(a.created_at)
      );
    case "oldest_first":
      return arr.sort(
        (a, b) => safeDate(a.created_at) - safeDate(b.created_at)
      );
    case "updated_recent":
      return arr.sort(
        (a, b) => safeDate(b.updated_at) - safeDate(a.updated_at)
      );
    case "updated_oldest":
      return arr.sort(
        (a, b) => safeDate(a.updated_at) - safeDate(b.updated_at)
      );
    default:
      return arr;
  }
}

interface UseTransitionsArgs {
  sscType: SSCType | "ALL";
  status: string;
  query: string;
  sort: SortOption;
}

export function useTransitions({
  sscType,
  status,
  query,
  sort,
}: UseTransitionsArgs) {
  const [transitions, setTransitions] = useState<ApiTransition[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const filters: Record<string, string> = {};
      if (sscType !== "ALL") filters.ssc_type = sscType;
      // "Completed" is client-side only — fetch all and filter locally
      if (status !== "ALL" && status !== "Completed") filters.status = status;
      if (query.trim()) filters.q = query.trim();
      const data = await transitionService.getAll(filters);
      setTransitions(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [sscType, status, query]);

  useEffect(() => {
    load();
  }, [load]);

  // "Completed" = all 5 DOI stages have all workflows ticked
  // Since we can't know that from the transition list alone, we use
  // overall_status === "Cut Over" as a proxy, OR filter by current_doi = 5
  // Best available signal: current_doi === 5 AND overall_status !== Hold/Cancelled
  const filtered = useMemo(() => {
    if (status !== "Completed") return transitions;
    return transitions.filter(
      (t) =>
        t.current_doi === 5 &&
        t.overall_status !== "Hold" &&
        t.overall_status !== "Cancelled" &&
        t.overall_status !== "Yet to Start"
    );
  }, [transitions, status]);

  // Apply sort client-side (fast, no extra API call)
  const sorted = useMemo(
    () => sortTransitions(filtered, sort),
    [filtered, sort]
  );
  const projects = useMemo(() => sorted.map(mapTransition), [sorted]);

  return { transitions: sorted, projects, loading, reload: load };
}
