import { DOI_STAGES } from "@/data/doiData";
import { cn } from "@/lib/utils";
import type { ApiDOIStage, ApiDOIWorkflow } from "@/services/doiService";

const BRANDTEAL = "#34a8b2";
const COLORDONE = "#16a34a";
const COLORPROGRESS = "#eab308";
const COLOREMPTY = "#e5e7eb";
const MONTHLABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mai",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dez",
];

const EXECUTION_GANTT_ROWS: Array<{ label: string; seqs: number[] }> = [
  { label: "Recruiting", seqs: [1] },
  { label: "Preparation of training material, IT & space", seqs: [2] },
  { label: "Preparation of process documentation", seqs: [3] },
  { label: "Onboarding / Training / KT / Cut-over", seqs: [4, 5] },
  { label: "Hypercare / Stabilization", seqs: [6, 7] },
];

const SUMMARY_KEYS = new Set([
  "strategic-planning",
  "budget",
  "operative-planning",
]);

function clean(date: string | null | undefined): string | null {
  if (!date) return null;
  return date.split("T")[0];
}

function toDate(date: string | null | undefined): Date | null {
  const cleaned = clean(date);
  if (!cleaned) return null;
  const parsed = new Date(cleaned);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function monthKey(year: number, month: number) {
  return year * 12 + month;
}

interface GanttBar {
  startKey: number;
  endKey: number;
}

function barFromDates(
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

function barFromWorkflows(workflows: ApiDOIWorkflow[]): GanttBar | null {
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

interface GanttRow {
  stageDef: (typeof DOI_STAGES)[0];
  label: string;
  bar: GanttBar | null;
  color: string;
  statusDot: "done" | "progress" | "empty";
}

interface DOIGanttProps {
  project: { id: string; currentDOI?: number };
  doiStages: ApiDOIStage[];
  onStageClick?: (stageKey: string) => void;
}

export function DOIGantt({ project, doiStages, onStageClick }: DOIGanttProps) {
  if (!doiStages || doiStages.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
        No DOI stage data available yet.
      </div>
    );
  }

  const allDates = doiStages
    .flatMap((stage) => [
      toDate(stage.start_date),
      toDate(stage.end_date),
      ...stage.workflows.flatMap((wf) => [
        toDate(wf.start_date),
        toDate(wf.end_date),
      ]),
    ])
    .filter(Boolean) as Date[];

  let minYear = new Date().getFullYear();
  let maxYear = minYear;
  if (allDates.length) {
    minYear = Math.min(...allDates.map((d) => d.getFullYear()));
    maxYear = Math.max(...allDates.map((d) => d.getFullYear()));
  }

  const years = Array.from(
    { length: maxYear - minYear + 1 },
    (_, i) => minYear + i
  );
  const cols = years.flatMap((year) =>
    Array.from({ length: 12 }, (_, month) => ({
      year,
      month,
      key: monthKey(year, month),
    }))
  );

  const ganttRows: GanttRow[] = [];

  for (const apiStage of doiStages) {
    const stageDef = DOI_STAGES.find((s) => s.key === apiStage.stage_key);
    if (!stageDef) continue;

    const isCurrent = stageDef.stage === (project.currentDOI ?? 1);
    const isComplete = stageDef.stage < (project.currentDOI ?? 1);

    const makeRow = (
      label: string,
      workflows: ApiDOIWorkflow[],
      stageBar?: GanttBar | null
    ): GanttRow => {
      const allDone =
        workflows.length > 0 && workflows.every((wf) => wf.is_completed);
      const anyDated = workflows.some((wf) => wf.start_date);
      const allDated =
        workflows.length > 0 &&
        workflows.every((wf) => wf.start_date && wf.end_date);
      const bar = barFromWorkflows(workflows) ?? stageBar ?? null;
      const color =
        allDone && allDated
          ? COLORDONE
          : isComplete || isCurrent || anyDated
            ? COLORPROGRESS
            : COLOREMPTY;
      const statusDot =
        allDone && allDated
          ? "done"
          : isCurrent || anyDated
            ? "progress"
            : "empty";
      return { stageDef, label, bar, color, statusDot };
    };

    const stageBar = barFromDates(apiStage.start_date, apiStage.end_date);

    if (SUMMARY_KEYS.has(apiStage.stage_key)) {
      ganttRows.push(
        makeRow(
          stageDef.subtitle || stageDef.title,
          apiStage.workflows,
          stageBar
        )
      );
    } else if (apiStage.stage_key === "execution") {
      for (const group of EXECUTION_GANTT_ROWS) {
        const workflows = apiStage.workflows.filter((wf) =>
          group.seqs.includes(wf.workflow_seq)
        );
        ganttRows.push(makeRow(group.label, workflows, stageBar));
      }
    } else if (apiStage.stage_key === "monitoring") {
      ganttRows.push(
        makeRow(
          "Tracking service effectivity improvement",
          apiStage.workflows,
          stageBar
        )
      );
    }
  }

  const grouped: Array<{ stageDef: (typeof DOI_STAGES)[0]; rows: GanttRow[] }> =
    [];
  for (const row of ganttRows) {
    const last = grouped[grouped.length - 1];
    if (last && last.stageDef.key === row.stageDef.key) last.rows.push(row);
    else grouped.push({ stageDef: row.stageDef, rows: [row] });
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <table
        className="w-full border-collapse text-[11px]"
        style={{ minWidth: 370 + cols.length * 38 }}
      >
        <thead>
          <tr>
            <th
              className="w-[150px] border-r border-white/20 px-3 py-2"
              style={{ backgroundColor: BRANDTEAL }}
            />
            <th
              className="w-[220px] border-r border-white/20 px-3 py-2"
              style={{ backgroundColor: BRANDTEAL }}
            />
            {years.map((year) => (
              <th
                key={year}
                colSpan={12}
                className="border-r border-white/20 px-2 py-2 text-center text-[11px] font-bold text-white"
                style={{ backgroundColor: BRANDTEAL }}
              >
                {year}
              </th>
            ))}
            <th className="w-[56px]" style={{ backgroundColor: BRANDTEAL }} />
          </tr>
          <tr>
            <th
              className="border-r border-white/20 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRANDTEAL }}
            >
              Degree of Implementation DOI
            </th>
            <th
              className="border-r border-white/20 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRANDTEAL }}
            >
              Work packages
            </th>
            {cols.map((col) => (
              <th
                key={col.key}
                className="border-r border-white/20 px-0 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-white last:border-r-0"
                style={{ backgroundColor: BRANDTEAL }}
              >
                {MONTHLABELS[col.month]}
              </th>
            ))}
            <th
              className="px-2 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRANDTEAL }}
            >
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {grouped.map(({ stageDef, rows }) => {
            const isCurrent = stageDef.stage === (project.currentDOI ?? 1);
            const isComplete = stageDef.stage < (project.currentDOI ?? 1);

            return rows.map((row, rowIndex) => (
              <tr
                key={`${stageDef.key}-${rowIndex}`}
                className="border-t border-border/40 transition-colors hover:bg-muted/10"
              >
                {rowIndex === 0 && (
                  <td
                    rowSpan={rows.length}
                    className="align-top border-r border-border/50 bg-card p-0"
                  >
                    <button
                      type="button"
                      onClick={() => onStageClick?.(stageDef.key)}
                      className="group relative flex h-full min-h-[40px] w-full items-center px-3 py-3 text-left transition-colors hover:bg-muted/30"
                    >
                      <div
                        className="absolute bottom-0 left-0 top-0 w-[3px]"
                        style={{
                          backgroundColor: isComplete
                            ? COLORDONE
                            : isCurrent
                              ? COLORPROGRESS
                              : "#d1d5db",
                        }}
                      />
                      <div className="flex items-center gap-1.5 pl-2">
                        <span
                          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                          style={{
                            backgroundColor: isComplete
                              ? COLORDONE
                              : isCurrent
                                ? BRANDTEAL
                                : "#9ca3af",
                          }}
                        >
                          {stageDef.stage}
                        </span>
                        <span className="text-[11px] font-semibold leading-tight text-foreground">
                          DOI {stageDef.stage} {stageDef.title}
                        </span>
                      </div>
                    </button>
                  </td>
                )}

                <td className="border-r border-border/50 bg-card px-3 py-2.5 align-middle text-[11px] leading-snug text-foreground">
                  {row.label}
                </td>

                {cols.map((col) => {
                  const inRange = row.bar
                    ? col.key >= row.bar.startKey && col.key <= row.bar.endKey
                    : false;
                  return (
                    <td
                      key={col.key}
                      className="relative border-r border-border/20 bg-card p-0 last:border-r-0"
                      style={{ height: 36 }}
                    >
                      {inRange && (
                        <div
                          className="absolute inset-x-0 inset-y-[5px] transition-colors"
                          style={{ backgroundColor: row.color }}
                        />
                      )}
                    </td>
                  );
                })}

                <td className="bg-card px-2 py-2 text-center align-middle">
                  <span
                    className={cn(
                      "inline-block h-2.5 w-2.5 rounded-full",
                      row.statusDot === "done" && "bg-rag-green",
                      row.statusDot === "progress" && "bg-yellow-500",
                      row.statusDot === "empty" && "bg-slate-300"
                    )}
                  />
                </td>
              </tr>
            ));
          })}
        </tbody>
      </table>
    </div>
  );
}
