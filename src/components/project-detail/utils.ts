// components/project-detail/utils.ts

import type { ApiTransition } from "@/services/transitionService";
import type { ApiDOIStage } from "@/services/doiService";
import type { LogEntry } from "./types";

// ── Date helpers ─────────────────────────────────────────────

export function fmtDate(value?: string | null): string {
  if (!value) return "—";
  return value.includes("T") ? value.split("T")[0] : value;
}

function stageStartMonth(stage: ApiDOIStage): number {
  if (!stage.start_date) return 0;
  return new Date(stage.start_date).getMonth();
}

function stageEndMonth(stage: ApiDOIStage): number {
  if (!stage.end_date) return stageStartMonth(stage) + 1;
  return Math.min(new Date(stage.end_date).getMonth() + 1, 12);
}

// ── Name helpers ─────────────────────────────────────────────

export function makeInitials(name: string): string {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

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

export function mapToProject(t: ApiTransition, doiStages: ApiDOIStage[]) {
  const workPackages = doiStages.flatMap((stage) =>
    stage.workflows.map((wf) => ({
      name: wf.workflow_label,
      start: stageStartMonth(stage),
      end: stageEndMonth(stage),
      progress: wf.is_completed ? 100 : 0,
      status: (wf.is_completed ? "green" : "white") as
        | "green"
        | "white"
        | "amber"
        | "red",
    }))
  );

  return {
    id: String(t.id),
    apiId: t.id,
    unit: t.unit ?? "",
    vertical: t.vertical ?? "",
    serviceArea: t.service_area ?? "",
    jobPosition: t.job_position ?? "",
    sscType: t.ssc_type as any,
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
