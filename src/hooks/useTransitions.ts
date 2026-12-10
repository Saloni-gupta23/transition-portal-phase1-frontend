import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { transitionService } from "@/services/transitionService";
import { normalizeStage, type ApiDOIStage } from "@/services/doiService";

function toCamel(s: string) {
  return s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

function flattenRow(t: any): any {
  const out: any = { ...t };
  const walk = (obj: any) => {
    if (!obj || typeof obj !== "object") return;
    if (Array.isArray(obj)) {
      for (const item of obj) {
        if (item && typeof item === "object") {
          const k =
            item.key ?? item.name ?? item.field ?? item.parameter ?? item.label;
          const v = item.value ?? item.val ?? item.data;
          if (
            k !== undefined &&
            v !== undefined &&
            v !== null &&
            String(v) !== ""
          ) {
            out[String(k)] = v;
            out[toCamel(String(k))] = v;
          }
          walk(item);
        }
      }
      return;
    }
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined && v !== null && String(v) !== "") {
        if (out[k] === undefined) out[k] = v;
        const c = toCamel(k);
        if (out[c] === undefined) out[c] = v;
        const snake = k.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());
        if (out[snake] === undefined) out[snake] = v;
      }
      if (v && typeof v === "object") walk(v);
    }
  };
  walk(t);
  for (const k of Object.keys({ ...out })) {
    const c = toCamel(k);
    if (out[c] === undefined) out[c] = out[k];
    const snake = k.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());
    if (out[snake] === undefined) out[snake] = out[k];
  }
  return out;
}

function applyAliases(out: any) {
  const groups: string[][] = [
    // owner_name first: the backend resolves it to the assigned TSSC user's
    // name, falling back to responsible_ssc_name. The detail page, On Hold and
    // Cancelled lists show the same value.
    [
      "owner_name",
      "responsibleSSC",
      "responsible_ssc",
      "resp_ssc",
      "respSSC",
      "responsibleSsc",
      "respSsc",
      "resp_ssc_name",
      "responsible_ssc_name",
    ],
    [
      "responsibleHQ",
      "responsible_hq",
      "resp_hq",
      "respHQ",
      "responsibleHq",
      "respHq",
      "resp_hq_name",
      "responsible_hq_name",
    ],
    [
      "requiredFTE",
      "required_fte",
      "fte",
      "no_of_fte",
      "fte_count",
      "fteCount",
      "requiredFte",
    ],
    [
      "agreementDateToHireByHQ",
      "agreement_date_to_hire_by_hq",
      "agreementDateToHire",
      "agreement_date_to_hire",
      "agreementDate",
      "agreement_date",
    ],
    [
      "hiringInlineWithHQRequirement",
      "hiring_inline_with_hq_requirement",
      "hiringInline",
      "hiring_inline",
    ],
    ["fteReleaseDate", "fte_release_date", "fteRelease", "fte_release"],
    ["startDateAsPerRelease", "start_date_as_per_release", "startAsPerRelease"],
    ["fteJoiningDate", "fte_joining_date", "fteJoining", "fte_joining"],
    ["candidateName", "candidate_name", "candidate"],
    ["serviceArea", "service_area", "serviceArea"],
    ["jobPosition", "job_position", "jobPosition"],
    ["capacityType", "capacity_type", "capacityType"],
    [
      "goLivePlanned",
      "go_live_planned",
      "go_live_planned_date",
      "golive_planned",
      "goLiveDate",
      "go_live_date",
      "golive_date",
      "goLive",
      "go_live",
    ],
    ["plannedStart", "planned_start_date", "planned_start", "plannedStart"],
    ["unit", "unit"],
    ["vertical", "vertical"],
    ["sscType", "ssc_type", "sscType"],
    ["overallStatus", "overall_status", "overallStatus"],
    ["serviceTitle", "service_title", "serviceTitle"],
  ];
  for (const names of groups) {
    let found: any = undefined;
    for (const n of names) {
      const v = out[n];
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        found = v;
        break;
      }
    }
    if (found !== undefined) for (const n of names) out[n] = found;
  }
  return out;
}

/** Wait after the last keystroke before searching, so typing sends one request. */
const SEARCH_DEBOUNCE_MS = 300;

/**
 * One page of the projects list. Search, filters, sort and paging all run on
 * the server (GET /transitions), so search covers every transition, not just
 * the rows on screen. On Hold and Cancelled are left out; they have their own pages.
 */
export function useTransitions(args: any = {}) {
  const page = Math.max(1, Number(args.page ?? 1));
  const pageSize = Number(args.limit ?? args.pageSize ?? 20);
  const rawSsc = args.ssc_type ?? args.sscType;
  const q = String(args.q ?? args.query ?? "").trim();
  const status = args.status;
  const sort = args.sort;

  const [rows, setRows] = useState<any[]>([]);
  const [doiStages, setDoiStages] = useState<Record<number, ApiDOIStage[]>>({});
  const [pagination, setPagination] = useState({
    page: 1,
    requestedPage: 1,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const updateTransitionStatus = useCallback(
    (id: number, newStatus: string, rag: any) => {
      setRows((prev: any[]) =>
        prev.map((t: any) =>
          Number(t.id) === Number(id)
            ? { ...t, overall_status: newStatus, gantt_rag_status: rag }
            : t,
        ),
      );
    },
    [],
  );

  const filters = useMemo(() => {
    const f: Record<string, string | number> = {
      page,
      limit: pageSize,
      exclude_status: "Hold,Cancelled",
      include: "doi",
    };
    if (rawSsc && rawSsc !== "ALL") f.ssc_type = String(rawSsc);
    if (status && status !== "ALL") f.status = String(status);
    if (sort) f.sort = String(sort);
    if (q) f.q = q;
    return f;
  }, [page, pageSize, rawSsc, status, sort, q]);

  const lastQ = useRef(q);
  useEffect(() => {
    let cancelled = false;
    // Debounce typing; other changes go out on the next tick, which also folds
    // a filter change and the page reset to 1 that follows it into one request.
    const delay = lastQ.current !== q ? SEARCH_DEBOUNCE_MS : 0;
    lastQ.current = q;
    const timer = setTimeout(async () => {
      try {
        const res = await transitionService.getAll(filters);
        if (cancelled) return;
        // DOI stages are kept apart from the rows: flattenRow would copy their
        // nested fields (start_date, results_text, ...) onto the transition.
        const stagesById: Record<number, ApiDOIStage[]> = {};
        setRows(
          res.data.map(({ doi_stages, ...r }) => {
            if (doi_stages) stagesById[r.id] = doi_stages.map(normalizeStage);
            return applyAliases(flattenRow(r));
          }),
        );
        setDoiStages(stagesById);
        setPagination({
          page: res.pagination.page,
          requestedPage: page,
          total: res.pagination.total,
          totalPages: Math.max(1, res.pagination.totalPages),
        });
      } catch (e) {
        console.log("LOAD ERROR:", e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, delay);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters, reloadKey, q, page]);

  const projects = useMemo(
    () =>
      rows.map((t: any) => ({
        ...t,
        id: String(t.id),
        sscType: t.ssc_type ?? t.sscType ?? "",
        overallStatus: t.overall_status ?? t.overallStatus ?? "",
        serviceTitle: t.service_title ?? t.serviceTitle ?? "",
        plannedStart: t.planned_start_date ?? t.plannedStart ?? null,
        goLivePlanned:
          t.goLivePlanned ??
          t.go_live_planned ??
          t.go_live_planned_date ??
          null,
      })),
    [rows],
  );

  const { total, totalPages } = pagination;
  const start = (pagination.page - 1) * pageSize;
  return {
    transitions: rows,
    projects,
    total,
    totalPages,
    doiStages,
    /** Set when the server moved a page past the end back to its last page. */
    clampedPage:
      pagination.page < pagination.requestedPage ? pagination.page : null,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(start + rows.length, total),
    counts: null,
    loading,
    error: null,
    reload,
    updateTransitionStatus,
  };
}
export default useTransitions;
