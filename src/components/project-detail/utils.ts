// components/project-detail/utils.ts

import type { ApiTransition } from "@/services/transitionService";
import type { ApiDOIStage } from "@/services/doiService";
import type {
  OverallStatus,
  Project,
  RAG,
  SSCType,
  WorkPackageProgress,
} from "@/data/mock";
import type { LogEntry } from "./types";

// ── Date helpers ─────────────────────────────────────────────

export function fmtDate(value?: string | null): string {
  if (!value) return "—";
  return value.includes("T") ? value.split("T")[0] : value;
}

/** Same normalisation, but empty string instead of an em dash. */
function fmtDateRaw(value?: string | null): string {
  if (!value) return "";
  return value.includes("T") ? value.split("T")[0] : value;
}

/**
 * Work-package bars are laid out on a 0–11 month axis relative to the earliest
 * stage in the project.
 *
 * These used to return a bare `getMonth()`, discarding the year entirely — so a
 * stage running Nov 2025 → Feb 2026 rendered as month 10 → month 1, i.e. a
 * backwards bar. `new Date('YYYY-MM-DD')` also parses as UTC midnight, which
 * shifts the month for viewers west of UTC, so dates are parsed from parts.
 */
function parseLocalDate(value?: string | null): Date | null {
  if (!value) return null;
  const head = value.includes("T") ? value.split("T")[0] : value;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(head);
  if (!m) {
    const d = new Date(head);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Absolute month index, so ranges spanning a year boundary stay ordered. */
function absoluteMonth(date: Date): number {
  return date.getFullYear() * 12 + date.getMonth();
}

function monthBounds(stages: ApiDOIStage[]): number {
  const all = stages
    .flatMap((s) => [parseLocalDate(s.start_date), parseLocalDate(s.end_date)])
    .filter((d): d is Date => d !== null);
  if (!all.length) return new Date().getFullYear() * 12;
  return Math.min(...all.map(absoluteMonth));
}

// ── Name helpers ─────────────────────────────────────────────

// Single implementation lives in lib/auth.tsx; this used to be a near-copy
// that disagreed on the empty-name case.
export { makeInitials } from "@/lib/auth";

// ── Log helpers ──────────────────────────────────────────────

export function parseLogs(raw: string | null | undefined): LogEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as LogEntry[];
    return [{ id: "legacy", authorName: "—", date: "", content: raw }];
  } catch {
    if (raw.trim()) {
      return [{ id: "legacy", authorName: "—", date: "", content: raw }];
    }
    return [];
  }
}

export function serializeLogs(logs: LogEntry[]): string {
  return JSON.stringify(logs);
}

export function formatLogDate(iso: string): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ── Transition mapper ────────────────────────────────────────

export function mapToProject(
  t: ApiTransition,
  doiStages: ApiDOIStage[],
): Project & {
  resultsText: string;
  nextStepsText: string;
  criticalPointsText: string;
} {
  const baseMonth = monthBounds(doiStages);
  const clampMonth = (n: number) => Math.min(Math.max(n, 0), 11);

  const workPackages: WorkPackageProgress[] = doiStages.flatMap((stage) => {
    const startDate = parseLocalDate(stage.start_date);
    const endDate = parseLocalDate(stage.end_date);
    const start = startDate
      ? clampMonth(absoluteMonth(startDate) - baseMonth)
      : 0;
    const end = endDate
      ? clampMonth(absoluteMonth(endDate) - baseMonth + 1)
      : clampMonth(start + 1);

    return stage.workflows.map((wf) => ({
      name: wf.workflow_label,
      start,
      end: Math.max(start, end),
      progress: wf.is_completed ? 100 : 0,
      status: (wf.is_completed
        ? "green"
        : "white") as WorkPackageProgress["status"],
    }));
  });

  return {
    id: String(t.id),
    apiId: t.id,
    transitionCode: t.transition_code ?? "",
    unit: t.unit ?? "",
    vertical: t.vertical ?? "",
    serviceArea: t.service_area ?? "",
    jobPosition: t.job_position ?? "",
    sscType: (t.ssc_type ?? "TSSC") as SSCType,
    requiredFTE: t.required_fte ?? 0,
    capacityType: t.capacity_type ?? "",
    overallStatus: (t.overall_status ?? "Yet to Start") as OverallStatus,
    currentDOI: t.current_doi ?? 1,
    rag: (t.rag_status ?? "Green") as RAG,
    plannedStart: fmtDateRaw(t.planned_start_date),
    plannedEnd: fmtDateRaw(t.planned_end_date),
    // ── Capacity / hiring fields ────────────────────────────────────────
    fteReleaseDate: fmtDateRaw(t.fte_release_date),
    startDateAsPerRelease: fmtDateRaw(t.start_date_as_per_release),
    agreementDateToHireByHQ: t.agreement_date_to_hire_by_hq ?? "",
    fteJoiningDate: fmtDateRaw(t.fte_joining_date),
    candidateName: t.candidate_name ?? "",
    hiringInlineWithHQRequirement: t.hiring_inline_with_hq_requirement ?? "",
    // ────────────────────────────────────────────────────────────────────
    cutoverDate: "",
    hypercareStart: "",
    hypercareEnd: "",
    ownerId: "",
    supportId: "",
    responsibleSSC: t.owner_name ?? "",
    responsibleHQ: t.responsible_hq_name ?? "",
    lastUpdated: t.updated_at ?? "",
    workPackages,
    resultsText: t.results_text ?? "",
    nextStepsText: t.next_steps_text ?? "",
    criticalPointsText: t.critical_points_text ?? "",
    results: t.results_text ? t.results_text.split("\n").filter(Boolean) : [],
    nextSteps: t.next_steps_text
      ? t.next_steps_text.split("\n").filter(Boolean)
      : [],
    criticalPoints: t.critical_points_text
      ? t.critical_points_text.split("\n").filter(Boolean)
      : [],
  };
}
