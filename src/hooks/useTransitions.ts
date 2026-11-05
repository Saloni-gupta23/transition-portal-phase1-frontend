// hooks/useTransitions.ts
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import type { Project, SSCType, OverallStatus, RAG } from "@/data/mock";
import type { SortOption } from "@/components/projects/ProjectsToolbar";

/** 'YYYY-MM-DD' or an ISO timestamp -> 'YYYY-MM-DD'. */
function dateOnly(value: string | null | undefined): string {
  if (!value) return "";
  return value.includes("T") ? value.split("T")[0] : value;
}

export function mapTransition(t: ApiTransition): Project {
  return {
    id: String(t.id),
    apiId: t.id,
    transitionCode: t.transition_code ?? "",
    unit: t.unit ?? "",
    vertical: t.vertical ?? "",
    serviceArea: t.service_area ?? "",
    jobPosition: t.job_position ?? "",
    sscType: (t.ssc_type as SSCType) ?? "TSSC",
    requiredFTE: t.required_fte ?? 0,
    capacityType: t.capacity_type ?? "",
    overallStatus: (t.overall_status ?? "Yet to Start") as OverallStatus,
    currentDOI: t.current_doi ?? 1,
    rag: (t.rag_status ?? "Green") as RAG,
    plannedStart: dateOnly(t.planned_start_date),
    goLivePlanned: dateOnly(t.go_live_planned_date),
    // ── Capacity / hiring fields ──────────────────────────────────────────
    fteReleaseDate: dateOnly(t.fte_release_date),
    startDateAsPerRelease: dateOnly(t.start_date_as_per_release),
    agreementDateToHireByHQ: t.agreement_date_to_hire_by_hq ?? "",
    fteJoiningDate: dateOnly(t.fte_joining_date),
    candidateName: t.candidate_name ?? "",
    hiringInlineWithHQRequirement: t.hiring_inline_with_hq_requirement ?? "",
    // ──────────────────────────────────────────────────────────────────────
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
  sort: SortOption,
): ApiTransition[] {
  const arr = [...list];
  switch (sort) {
    case "newest_first":
      return arr.sort(
        (a, b) => safeDate(b.created_at) - safeDate(a.created_at),
      );
    case "oldest_first":
      return arr.sort(
        (a, b) => safeDate(a.created_at) - safeDate(b.created_at),
      );
    case "updated_recent":
      return arr.sort(
        (a, b) => safeDate(b.updated_at) - safeDate(a.updated_at),
      );
    case "updated_oldest":
      return arr.sort(
        (a, b) => safeDate(a.updated_at) - safeDate(b.updated_at),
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
  const [error, setError] = useState<string | null>(null);

  // Guards against a slow earlier response overwriting a newer one when the
  // user types quickly in the search box.
  const requestSeq = useRef(0);

  const load = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);
    try {
      const filters: Record<string, string> = {};
      if (sscType !== "ALL") filters.ssc_type = sscType;
      // "Completed" is client-side only — fetch all and filter locally
      if (status !== "ALL" && status !== "Completed") filters.status = status;
      if (query.trim()) filters.q = query.trim();
      const data = await transitionService.getAll(filters);
      if (seq !== requestSeq.current) return;
      setTransitions(data);
    } catch (e) {
      if (seq !== requestSeq.current) return;
      console.error("Failed to load transitions", e);
      setError(e instanceof Error ? e.message : "Failed to load transitions.");
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [sscType, status, query]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (status !== "Completed") return transitions;
    return transitions.filter(
      (t) =>
        t.current_doi === 5 &&
        t.overall_status !== "Hold" &&
        t.overall_status !== "Cancelled" &&
        t.overall_status !== "Yet to Start",
    );
  }, [transitions, status]);

  const sorted = useMemo(
    () => sortTransitions(filtered, sort),
    [filtered, sort],
  );
  const projects = useMemo(() => sorted.map(mapTransition), [sorted]);

  const updateTransitionStatus = useCallback(
    (id: number, overallStatus: string, ragStatus: string | null) => {
      // Prevent an in-flight list request started before the update from
      // replacing this newer status with stale data.
      requestSeq.current += 1;
      setTransitions((current) => {
        if (status !== "ALL" && status !== overallStatus) {
          return current.filter((transition) => transition.id !== id);
        }
        return current.map((transition) =>
          transition.id === id
            ? {
                ...transition,
                overall_status: overallStatus,
                rag_status: ragStatus,
                gantt_rag_status:
                  ragStatus === "green" ||
                  ragStatus === "amber" ||
                  ragStatus === "red"
                    ? ragStatus
                    : null,
              }
            : transition,
        );
      });
    },
    [status],
  );

  return {
    transitions: sorted,
    projects,
    loading,
    error,
    reload: load,
    updateTransitionStatus,
  };
}
