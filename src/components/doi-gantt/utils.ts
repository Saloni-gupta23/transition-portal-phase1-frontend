// components/doi-gantt/utils.ts
import { DOI_STAGES } from "@/data/doiData";
import type { ApiDOIStage, ApiDOIWorkflow } from "@/services/doiService";
import { EXECUTION_GANTT_ROWS, SUMMARY_KEYS } from "./constants";
import type { GanttBar, GanttCol, GanttRow, GroupedStage } from "./types";
import type { RagStatus } from "./RagStatusCell";
import { rollupRagValues } from "@/lib/doiStatusRollup";

const BAR_COLOR = "#d1d5db";

// ── Date helpers ─────────────────────────────────────────────────────────────

export function clean(date: string | null | undefined): string | null {
  if (!date) return null;
  return date.split("T")[0];
}

/**
 * Parses 'YYYY-MM-DD' into a LOCAL-time Date.
 *
 * `new Date("2025-03-01")` parses as UTC midnight, and every caller then reads
 * it back with the local getters (getFullYear/getMonth) — which shifts the
 * calendar date, and therefore the Gantt column, by one for any viewer west of
 * UTC. Constructing from parts keeps the calendar date the user typed.
 */
export function toDate(date: string | null | undefined): Date | null {
  const cleaned = clean(date);
  if (!cleaned) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleaned);
  if (m) {
    const parsed = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(cleaned);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Local-time 'YYYY-MM-DD'. Avoids toISOString(), which converts to UTC. */
function formatLocal(d: Date): string {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

export function monthKey(year: number, month: number): number {
  return year * 12 + month;
}

// ── Bar builders ─────────────────────────────────────────────────────────────

export function barFromDates(
  start: string | null | undefined,
  end: string | null | undefined,
): GanttBar | null {
  const startDate = toDate(start);
  if (!startDate) return null;
  const endDate = toDate(end) ?? startDate;

  const startKey = monthKey(startDate.getFullYear(), startDate.getMonth());
  const endKey = monthKey(endDate.getFullYear(), endDate.getMonth());

  // Bad data (end before start) produced a negative-width bar. Clamp instead.
  return { startKey, endKey: Math.max(startKey, endKey) };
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
  const startKey = monthKey(minStart.getFullYear(), minStart.getMonth());
  const endKey = monthKey(maxEnd.getFullYear(), maxEnd.getMonth());
  return { startKey, endKey: Math.max(startKey, endKey) };
}

function pickStartDate(workflows: ApiDOIWorkflow[]): string | null {
  const dates = workflows
    .map((wf) => toDate(wf.start_date))
    .filter(Boolean) as Date[];
  if (!dates.length) return null;
  return formatLocal(dates.reduce((a, b) => (a < b ? a : b)));
}

function pickEndDate(workflows: ApiDOIWorkflow[]): string | null {
  const dates = workflows
    .map((wf) => toDate(wf.end_date))
    .filter(Boolean) as Date[];
  if (!dates.length) return null;
  return formatLocal(dates.reduce((a, b) => (a > b ? a : b)));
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
    (_, i) => minYear + i,
  );
  const cols: GanttCol[] = years.flatMap((year) =>
    Array.from({ length: 12 }, (_, month) => ({
      year,
      month,
      key: monthKey(year, month),
    })),
  );
  return { years, cols };
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function pickMilestoneType(
  workflows: ApiDOIWorkflow[],
): ApiDOIWorkflow["milestone_type"] {
  // Explicit Go Live / Monitoring markers take precedence over the automatic
  // "milestone completed" marker generated when a workflow turns green.
  const explicitMarker = workflows.find(
    (wf) =>
      wf.milestone_type === "golive" || wf.milestone_type === "monitoring",
  );
  if (explicitMarker) return explicitMarker.milestone_type;

  for (const wf of workflows) {
    if (wf.milestone_type) return wf.milestone_type;
  }
  return null;
}

/**
 * One Gantt row can cover several workflows, so its circle is a roll-up of
 * them. This used to return the first non-null status in the row while the
 * setter below wrote only the row's *first* workflow — so clearing a row whose
 * colour came from a later workflow appeared to do nothing.
 */
function pickRagStatus(workflows: ApiDOIWorkflow[]): RagStatus {
  return rollupRagValues(
    workflows.map((wf) => wf.rag_status as RagStatus),
  ) as RagStatus;
}

// ── Row builder ──────────────────────────────────────────────────────────────

export function buildGanttRows(
  doiStages: ApiDOIStage[],
  currentDOI: number,
  onSetMilestone?: (
    stageKey: string,
    workflowSeq: number,
    type: "milestone" | "golive" | "monitoring" | null,
  ) => void,
  onSetRagStatus?: (
    stageKey: string,
    // Every workflow behind the row, not just the first — see pickRagStatus.
    workflowSeqs: number[],
    status: RagStatus,
  ) => void,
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
      striped = false,
      allowGoLive = false,
    ): GanttRow => {
      const anyDated = workflows.some((wf) => wf.start_date);
      const bar = barFromWorkflows(workflows) ?? stageBar ?? null;
      const milestoneType = pickMilestoneType(workflows);
      const ragStatus = pickRagStatus(workflows);
      const milestoneWfSeq =
        (allowGoLive ? workflows[workflows.length - 1] : workflows[0])
          ?.workflow_seq ?? 1;
      const wfSeqs = workflows.map((wf) => wf.workflow_seq);
      const barStartDate =
        pickStartDate(workflows) ?? apiStage.start_date ?? null;
      const barEndDate = pickEndDate(workflows) ?? apiStage.end_date ?? null;

      return {
        stageDef,
        label,
        bar,
        color: BAR_COLOR,
        striped,
        barStartDate,
        barEndDate,
        ragStatus,
        milestoneType,
        allowGoLive,
        onSetMilestone: onSetMilestone
          ? (type) => onSetMilestone(apiStage.stage_key, milestoneWfSeq, type)
          : undefined,
        onSetRagStatus:
          onSetRagStatus && wfSeqs.length
            ? (status) => onSetRagStatus(apiStage.stage_key, wfSeqs, status)
            : undefined,
      };
    };

    if (SUMMARY_KEYS.has(apiStage.stage_key)) {
      rows.push(
        makeRow(stageDef.subtitle || stageDef.title, apiStage.workflows),
      );
    } else if (apiStage.stage_key === "execution") {
      EXECUTION_GANTT_ROWS.forEach((group, i) => {
        const grouped = apiStage.workflows.filter((wf) =>
          group.seqs.includes(wf.workflow_seq),
        );
        // Go Live only on the last work package (backend utils/doiStatus.js).
        const isLast = i === EXECUTION_GANTT_ROWS.length - 1;
        rows.push(makeRow(group.label, grouped, group.striped, isLast));
      });
    } else if (apiStage.stage_key === "monitoring") {
      rows.push(
        makeRow(
          "Tracking service effectivity improvement",
          apiStage.workflows,
          false,
          true,
        ),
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
