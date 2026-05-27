// components/doi-gantt/utils.ts

import { DOI_STAGES } from "@/data/doiData";
import type { ApiDOIStage, ApiDOIWorkflow } from "@/services/doiService";
import {
  COLORDONE,
  COLORPROGRESS,
  COLORATRISK,
  COLORBLOCKED,
  COLOREMPTY,
  EXECUTION_GANTT_ROWS,
  SUMMARY_KEYS,
} from "./constants";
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
  if (isComplete) return "done"; // stage passed, counts as done
  if (isCurrent) return "progress";
  if (anyDated) return "progress";
  return "empty";
}

function deriveColor(status: StatusDotKey, anyDated: boolean): string {
  switch (status) {
    case "done":
      return COLORDONE;
    case "progress":
      return COLORPROGRESS;
    case "at_risk":
      return COLORATRISK;
    case "blocked":
      return COLORBLOCKED;
    default:
      return anyDated ? COLOREMPTY : COLOREMPTY;
  }
}

// ── Row builder ──────────────────────────────────────────────────────────────

export function buildGanttRows(
  doiStages: ApiDOIStage[],
  currentDOI: number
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
      const color = deriveColor(status, anyDated);

      return { stageDef, label, bar, color, statusDot: status, striped };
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
