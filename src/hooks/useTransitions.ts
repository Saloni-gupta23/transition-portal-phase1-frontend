// hooks/useTransitions.ts
//
// Handles fetching transitions from the API, applying filters,
// and mapping raw ApiTransition → the Project shape the table expects.

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import type { SSCType } from "@/data/mock";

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

interface UseTransitionsArgs {
  sscType: SSCType | "ALL";
  status: string;
  query: string;
}

export function useTransitions({ sscType, status, query }: UseTransitionsArgs) {
  const [transitions, setTransitions] = useState<ApiTransition[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const filters: Record<string, string> = {};
      if (sscType !== "ALL") filters.ssc_type = sscType;
      if (status !== "ALL") filters.status = status;
      if (query.trim()) filters.q = query.trim();
      const data = await transitionService.getAll(filters);
      // Exclude "Hold" — those go to Draft Dashboard
      setTransitions(data.filter((t) => t.overall_status !== "Hold"));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [sscType, status, query]);

  useEffect(() => {
    load();
  }, [load]);

  const projects = useMemo(() => transitions.map(mapTransition), [transitions]);

  return { transitions, projects, loading, reload: load };
}
