// src/hooks/useTransitions.ts - FINAL - PURA CODE
import { useState, useEffect, useCallback, useMemo } from "react";
import { transitionService } from "@/services/transitionService";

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
          const k = item.key ?? item.name ?? item.field ?? item.parameter ?? item.label;
          const v = item.value ?? item.val ?? item.data;
          if (k !== undefined && v !== undefined && v !== null && String(v) !== "") {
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
    ["responsibleSSC", "responsible_ssc", "resp_ssc", "respSSC", "responsibleSsc", "respSsc", "resp_ssc_name", "responsible_ssc_name"],
    ["responsibleHQ", "responsible_hq", "resp_hq", "respHQ", "responsibleHq", "respHq", "resp_hq_name", "responsible_hq_name"],
    ["requiredFTE", "required_fte", "fte", "no_of_fte", "fte_count", "fteCount", "requiredFte"],
    ["agreementDateToHireByHQ", "agreement_date_to_hire_by_hq", "agreementDateToHire", "agreement_date_to_hire", "agreementDate", "agreement_date"],
    ["hiringInlineWithHQRequirement", "hiring_inline_with_hq_requirement", "hiringInline", "hiring_inline"],
    ["fteReleaseDate", "fte_release_date", "fteRelease", "fte_release"],
    ["startDateAsPerRelease", "start_date_as_per_release", "startAsPerRelease"],
    ["fteJoiningDate", "fte_joining_date", "fteJoining", "fte_joining"],
    ["candidateName", "candidate_name", "candidate"],
    ["serviceArea", "service_area", "serviceArea"],
    ["jobPosition", "job_position", "jobPosition"],
    ["capacityType", "capacity_type", "capacityType"],
    ["goLivePlanned", "go_live_planned", "go_live_planned_date", "golive_planned", "goLiveDate", "go_live_date", "golive_date", "goLive", "go_live"],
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
      if (v !== undefined && v !== null && String(v).trim() !== "") { found = v; break; }
    }
    if (found !== undefined) for (const n of names) out[n] = found;
  }
  return out;
}

export function useTransitions(args: any = {}) {
  const page = args.page ?? 1;
  const pageSize = args.limit ?? args.pageSize ?? 20;
  const rawSsc = args.ssc_type ?? args.sscType;
  const rawQ = args.q ?? args.query;
  const status = args.status;
  const sort = args.sort;

  const [allRows, setAllRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const updateTransitionStatus = useCallback((id: number, newStatus: string, rag: any) => {
    setAllRows((prev: any[]) => prev.map((t: any) => Number(t.id) === Number(id) ? { ...t, overall_status: newStatus, gantt_rag_status: rag } : t));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        // Every row in one request. Walking 20-row pages (and then fetching
        // rows one by one for owner/HQ, which the list already includes)
        // ran into the rate limiter once there were thousands of transitions.
        const res = await transitionService.getAll({ limit: "all" });
        const all = res.data.map((r: any) => applyAliases(flattenRow(r)));
        if (cancelled) return;
        setAllRows(all);
      } catch (e) { console.log("LOAD ERROR:", e); }
      finally { if (!cancelled) setLoading(false); }
    };
    load();
    return () => { cancelled = true; };
  }, [reloadKey]);

  const filtered = useMemo(
    () =>
      allRows.filter((t: any) => {
        if (t.overall_status === "Hold" || t.overall_status === "Cancelled") return false;
        if (rawSsc && rawSsc !== "ALL") {
          const v = String(t.ssc_type ?? t.sscType ?? "").toUpperCase();
          if (v !== String(rawSsc).toUpperCase()) return false;
        }
        if (status && status !== "ALL") {
          if (String(t.overall_status ?? "") !== String(status)) return false;
        }
        if (rawQ && String(rawQ).trim()) {
          const q = String(rawQ).toLowerCase();
          const hay = `${t.service_area ?? ""} ${t.service_title ?? ""} ${t.id ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
    [allRows, rawSsc, rawQ, status],
  );

  const sorted = useMemo(
    () =>
      [...filtered].sort((a: any, b: any) => {
        const da = new Date(a.created_at ?? 0).getTime();
        const db = new Date(b.created_at ?? 0).getTime();
        if (sort === "oldest_first") return da - db;
        return db - da;
      }),
    [filtered, sort],
  );

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const pageRows = useMemo(
    () => sorted.slice(start, start + pageSize),
    [sorted, start, pageSize],
  );
  const projects = useMemo(
    () =>
      pageRows.map((t: any) => ({
        ...t,
        id: String(t.id),
        sscType: t.ssc_type ?? t.sscType ?? "",
        overallStatus: t.overall_status ?? t.overallStatus ?? "",
        serviceTitle: t.service_title ?? t.serviceTitle ?? "",
        plannedStart: t.planned_start_date ?? t.plannedStart ?? null,
        goLivePlanned: t.goLivePlanned ?? t.go_live_planned ?? t.go_live_planned_date ?? null,
      })),
    [pageRows],
  );

  return { transitions: pageRows, projects, total, totalPages, from: total === 0 ? 0 : start + 1, to: Math.min(start + pageSize, total), counts: null, loading, error: null, reload, updateTransitionStatus };
}
export default useTransitions;