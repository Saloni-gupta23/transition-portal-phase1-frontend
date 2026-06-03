// components/doi-gantt/utils.ts
import { DOI_STAGES } from "@/data/doiData";
import type { ApiDOIStage, ApiDOIWorkflow } from "@/services/doiService";
import { EXECUTION_GANTT_ROWS, SUMMARY_KEYS } from "./constants";
import type { GanttBar, GanttCol, GanttRow, GroupedStage } from "./types";
import type { StatusDotKey } from "./constants";

// ── Date helpers ─────────────────────────────────────────────────────────────

export function clean(date: string | null | undefined): string | null {
  if (!date) return null;
  return date.split("T")[0];
}

export function toDate(date: string | null | undefined): Date | null {
  const cleaned = clean(date);
  if (!cleaned) return null;
  const parsed = new Date(cleaned);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function monthKey(year: number, month: number): number {
  return year * 12 + month;
}

// ── Bar builders ─────────────────────────────────────────────────────────────

export function barFromDates(
  start: string | null | undefined,
  end: string | null | undefined
): GanttBar | null {
  const startDate = toDate(start);
  const endDate = toDate(end) ?? startDate;
  if (!startDate) return null;
  return {
    startKey: monthKey(startDate.getFullYear(), startDate.getMonth()),
    endKey: monthKey(endDate!.getFullYear(), endDate!.getMonth()),
  };
}

export function barFromWorkflows(workflows: ApiDOIWorkflow[]): GanttBar | null {
  const starts = workflows
    .map((wf) => toDate(wf.start_date))
    .filter(Boolean) as Date[];
  const ends = workflows
    .map((wf) => toDate(wf.end_date))
    .filter(Boolean) as Date[];
  if (!starts.length) return null;
  const minStart = starts.reduce((a, b) => (a < b ? a : b));
  const maxEnd = ends.length
    ? ends.reduce((a, b) => (a > b ? a : b))
    : minStart;
  return {
    startKey: monthKey(minStart.getFullYear(), minStart.getMonth()),
    endKey: monthKey(maxEnd.getFullYear(), maxEnd.getMonth()),
  };
}

/** Returns the earliest start date string across workflows */
function pickStartDate(workflows: ApiDOIWorkflow[]): string | null {
  const dates = workflows
    .map((wf) => toDate(wf.start_date))
    .filter(Boolean) as Date[];
  if (!dates.length) return null;
  const min = dates.reduce((a, b) => (a < b ? a : b));
  return min.toISOString().split("T")[0];
}

/** Returns the latest end date string across workflows */
function pickEndDate(workflows: ApiDOIWorkflow[]): string | null {
  const dates = workflows
    .map((wf) => toDate(wf.end_date))
    .filter(Boolean) as Date[];
  if (!dates.length) return null;
  const max = dates.reduce((a, b) => (a > b ? a : b));
  return max.toISOString().split("T")[0];
}

// ── Column builder ───────────────────────────────────────────────────────────

export function buildCols(doiStages: ApiDOIStage[]): {
  years: number[];
  cols: GanttCol[];
} {
  const allDates = doiStages
    .flatMap((s) => [
      toDate(s.start_date),
      toDate(s.end_date),
      ...s.workflows.flatMap((wf) => [
        toDate(wf.start_date),
        toDate(wf.end_date),
      ]),
    ])
    .filter(Boolean) as Date[];

  const currentYear = new Date().getFullYear();
  const minYear = allDates.length
    ? Math.min(...allDates.map((d) => d.getFullYear()))
    : currentYear;
  const maxYear = allDates.length
    ? Math.max(...allDates.map((d) => d.getFullYear()))
    : currentYear;

  const years = Array.from(
    { length: maxYear - minYear + 1 },
    (_, i) => minYear + i
  );
  const cols: GanttCol[] = years.flatMap((year) =>
    Array.from({ length: 12 }, (_, month) => ({
      year,
      month,
      key: monthKey(year, month),
    }))
  );
  return { years, cols };
}

// ── Status helpers ───────────────────────────────────────────────────────────

function deriveStatus(
  workflows: ApiDOIWorkflow[],
  isCurrent: boolean,
  isComplete: boolean,
  anyDated: boolean
): StatusDotKey {
  if (workflows.length === 0) return "empty";
  const allDone = workflows.every((wf) => wf.is_completed);
  const allDated = workflows.every((wf) => wf.start_date && wf.end_date);
  if (allDone && allDated) return "done";
  if (isComplete) return "done";
  if (isCurrent) return "progress";
  if (anyDated) return "progress";
  return "empty";
}

const BAR_COLOR = "#d1d5db";

// ── Milestone type helper ────────────────────────────────────────────────────

function pickMilestoneType(
  workflows: ApiDOIWorkflow[]
): "milestone" | "golive" | "monitoring" | null {
  for (const wf of workflows) {
    if (wf.milestone_type) return wf.milestone_type as any;
  }
  return null;
}

// ── Row builder ──────────────────────────────────────────────────────────────

export function buildGanttRows(
  doiStages: ApiDOIStage[],
  currentDOI: number,
  onSetMilestone?: (
    stageKey: string,
    workflowSeq: number,
    type: "milestone" | "golive" | "monitoring" | null
  ) => void
): GanttRow[] {
  const rows: GanttRow[] = [];

  for (const apiStage of doiStages) {
    const stageDef = DOI_STAGES.find((s) => s.key === apiStage.stage_key);
    if (!stageDef) continue;

    const isCurrent = stageDef.stage === currentDOI;
    const isComplete = stageDef.stage < currentDOI;
    const stageBar = barFromDates(apiStage.start_date, apiStage.end_date);

    const makeRow = (
      label: string,
      workflows: ApiDOIWorkflow[],
      striped = false
    ): GanttRow => {
      const anyDated = workflows.some((wf) => wf.start_date);
      const bar = barFromWorkflows(workflows) ?? stageBar ?? null;
      const status = deriveStatus(workflows, isCurrent, isComplete, anyDated);
      const milestoneType = pickMilestoneType(workflows);
      const firstWfSeq = workflows[0]?.workflow_seq ?? 1;

      // Precise dates for tooltip + date-accurate bar rendering
      const barStartDate =
        pickStartDate(workflows) ?? apiStage.start_date ?? null;
      const barEndDate = pickEndDate(workflows) ?? apiStage.end_date ?? null;

      return {
        stageDef,
        label,
        bar,
        color: BAR_COLOR,
        statusDot: status,
        striped,
        milestoneType,
        barStartDate,
        barEndDate,
        onSetMilestone: onSetMilestone
          ? (type) => onSetMilestone(apiStage.stage_key, firstWfSeq, type)
          : undefined,
      };
    };

    if (SUMMARY_KEYS.has(apiStage.stage_key)) {
      rows.push(
        makeRow(stageDef.subtitle || stageDef.title, apiStage.workflows)
      );
    } else if (apiStage.stage_key === "execution") {
      for (const group of EXECUTION_GANTT_ROWS) {
        const grouped = apiStage.workflows.filter((wf) =>
          group.seqs.includes(wf.workflow_seq)
        );
        rows.push(makeRow(group.label, grouped, group.striped));
      }
    } else if (apiStage.stage_key === "monitoring") {
      rows.push(
        makeRow("Tracking service effectivity improvement", apiStage.workflows)
      );
    }
  }

  return rows;
}

// ── Grouping ─────────────────────────────────────────────────────────────────

export function groupRows(rows: GanttRow[]): GroupedStage[] {
  const grouped: GroupedStage[] = [];
  for (const row of rows) {
    const last = grouped[grouped.length - 1];
    if (last && last.stageDef.key === row.stageDef.key) {
      last.rows.push(row);
    } else {
      grouped.push({ stageDef: row.stageDef, rows: [row] });
    }
  }
  return grouped;
}
