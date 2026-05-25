import { Link } from "@tanstack/react-router";
import { DOI_STAGES } from "@/data/doiData";
import { cn } from "@/lib/utils";
import type { ApiDOIStage, ApiDOIWorkflow } from "@/services/doiService";

const BRAND_TEAL = "#34a8b2";
const COLOR_DONE = "#16a34a"; // green — all workflows done + dated
const COLOR_PROGRESS = "#eab308"; // yellow — in progress
const COLOR_EMPTY = "#e5e7eb"; // light grey — not started

const MONTH_LABELS = [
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

// DOI-4 Execution workflow groupings
const EXECUTION_GANTT_ROWS: Array<{ label: string; seqs: number[] }> = [
  { label: "Recruiting", seqs: [1] },
  { label: "Preparation of training material, IT & space", seqs: [2] },
  { label: "Preparation of process & documentation", seqs: [3] },
  { label: "Onboarding / Training / KT + Cut-over", seqs: [4, 5] },
  { label: "Hypercare / Stabilization", seqs: [6, 7] },
];

const SUMMARY_KEYS = new Set([
  "strategic-planning",
  "budget",
  "operative-planning",
]);

function clean(d: string | null | undefined): string | null {
  if (!d) return null;
  return d.split("T")[0];
}

function toDate(d: string | null | undefined): Date | null {
  const c = clean(d);
  if (!c) return null;
  const dt = new Date(c);
  return isNaN(dt.getTime()) ? null : dt;
}

function monthKey(y: number, m: number) {
  return y * 12 + m;
}

interface GanttBar {
  startKey: number;
  endKey: number;
}

function barFromDates(
  start: string | null | undefined,
  end: string | null | undefined
): GanttBar | null {
  const sd = toDate(start);
  const ed = toDate(end) ?? sd;
  if (!sd) return null;
  return {
    startKey: monthKey(sd.getFullYear(), sd.getMonth()),
    endKey: monthKey(ed!.getFullYear(), ed!.getMonth()),
  };
}

function barFromWorkflows(wfs: ApiDOIWorkflow[]): GanttBar | null {
  const starts = wfs.map((w) => toDate(w.start_date)).filter(Boolean) as Date[];
  const ends = wfs.map((w) => toDate(w.end_date)).filter(Boolean) as Date[];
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
  project: {
    id: string;
    plannedStart?: string;
    currentDOI?: number;
    [key: string]: any;
  };
  doiStages: ApiDOIStage[];
}

export function DOIGantt({ project, doiStages }: DOIGanttProps) {
  if (!doiStages || doiStages.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
        No DOI stage data available yet.
      </div>
    );
  }

  // Build all month columns from actual dates in data
  const allDates: Date[] = doiStages
    .flatMap((s) => [
      toDate(s.start_date),
      toDate(s.end_date),
      ...s.workflows.flatMap((w) => [toDate(w.start_date), toDate(w.end_date)]),
    ])
    .filter(Boolean) as Date[];

  let minYear = new Date().getFullYear();
  let maxYear = minYear;
  if (allDates.length) {
    minYear = Math.min(...allDates.map((d) => d.getFullYear()));
    maxYear = Math.max(...allDates.map((d) => d.getFullYear()));
  }

  // Always show full years
  const years = Array.from(
    { length: maxYear - minYear + 1 },
    (_, i) => minYear + i
  );
  type MonthCol = { year: number; month: number; key: number };
  const cols: MonthCol[] = years.flatMap((y) =>
    Array.from({ length: 12 }, (_, m) => ({
      year: y,
      month: m,
      key: monthKey(y, m),
    }))
  );

  // Build gantt rows
  const ganttRows: GanttRow[] = [];

  for (const apiStage of doiStages) {
    const stageDef = DOI_STAGES.find((s) => s.key === apiStage.stage_key);
    if (!stageDef) continue;
    const isCurrent = stageDef.stage === (project.currentDOI ?? 1);
    const isComplete = stageDef.stage < (project.currentDOI ?? 1);

    const makeRow = (
      label: string,
      wfs: ApiDOIWorkflow[],
      stageBar?: GanttBar | null
    ): GanttRow => {
      const allDone = wfs.length > 0 && wfs.every((w) => w.is_completed);
      const anyDated = wfs.some((w) => w.start_date);
      const allDated =
        wfs.length > 0 && wfs.every((w) => w.start_date && w.end_date);
      const bar = barFromWorkflows(wfs) ?? stageBar ?? null;
      const color =
        allDone && allDated
          ? COLOR_DONE
          : isComplete || isCurrent || anyDated
            ? COLOR_PROGRESS
            : COLOR_EMPTY;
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
        const wfs = apiStage.workflows.filter((w) =>
          group.seqs.includes(w.workflow_seq)
        );
        ganttRows.push(makeRow(group.label, wfs, stageBar));
      }
    } else if (apiStage.stage_key === "monitoring") {
      ganttRows.push(
        makeRow(
          "Tracking service effectivity & improvement",
          apiStage.workflows,
          stageBar
        )
      );
    }
  }

  // Group by stage for rowspan
  type Group = { stageDef: (typeof DOI_STAGES)[0]; rows: GanttRow[] };
  const grouped: Group[] = [];
  for (const row of ganttRows) {
    const last = grouped[grouped.length - 1];
    if (last && last.stageDef.key === row.stageDef.key) last.rows.push(row);
    else grouped.push({ stageDef: row.stageDef, rows: [row] });
  }

  // Year groups for header
  const yearGroups = years.map((y) => ({ year: y, count: 12 }));

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table
        className="border-collapse text-[11px]"
        style={{ minWidth: `${370 + cols.length * 38}px`, width: "100%" }}
      >
        <thead>
          {/* Year row */}
          <tr>
            <th
              className="w-[150px] border-r border-white/20 px-3 py-2"
              style={{ backgroundColor: BRAND_TEAL }}
            />
            <th
              className="w-[200px] border-r border-white/20 px-3 py-2"
              style={{ backgroundColor: BRAND_TEAL }}
            />
            {yearGroups.map(({ year, count }) => (
              <th
                key={year}
                colSpan={count}
                className="border-r border-white/20 px-2 py-2 text-center text-[11px] font-bold text-white"
                style={{ backgroundColor: BRAND_TEAL }}
              >
                {year}
              </th>
            ))}
            <th className="w-[56px]" style={{ backgroundColor: BRAND_TEAL }} />
          </tr>
          {/* Month row */}
          <tr>
            <th
              className="border-r border-white/20 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRAND_TEAL }}
            >
              Degree of Implementation (DOI)
            </th>
            <th
              className="border-r border-white/20 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRAND_TEAL }}
            >
              Work packages
            </th>
            {cols.map((col) => (
              <th
                key={col.key}
                className="border-r border-white/20 px-0 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-white last:border-r-0"
                style={{ backgroundColor: BRAND_TEAL }}
              >
                {MONTH_LABELS[col.month]}
              </th>
            ))}
            <th
              className="px-2 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRAND_TEAL }}
            >
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {grouped.map(({ stageDef, rows }) => {
            const isCurrent = stageDef.stage === (project.currentDOI ?? 1);
            const isComplete = stageDef.stage < (project.currentDOI ?? 1);

            return rows.map((row, rIdx) => (
              <tr
                key={`${stageDef.key}-${rIdx}`}
                className="border-t border-border/40 hover:bg-muted/10 transition-colors"
              >
                {/* Stage cell */}
                {rIdx === 0 && (
                  <td
                    rowSpan={rows.length}
                    className="align-top border-r border-border/50 bg-card p-0"
                  >
                    <Link
                      to="/projects/$id/doi/$stage"
                      params={{ id: project.id, stage: stageDef.key }}
                      className="group relative flex h-full min-h-[40px] items-center px-3 py-3 hover:bg-muted/30 transition-colors"
                    >
                      <div
                        className="absolute left-0 top-0 bottom-0 w-[3px]"
                        style={{
                          backgroundColor: isComplete
                            ? COLOR_DONE
                            : isCurrent
                              ? COLOR_PROGRESS
                              : "#d1d5db",
                        }}
                      />
                      <div className="pl-2 flex items-center gap-1.5">
                        <span
                          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                          style={{
                            backgroundColor: isComplete
                              ? COLOR_DONE
                              : isCurrent
                                ? BRAND_TEAL
                                : "#9ca3af",
                          }}
                        >
                          {isComplete ? "✓" : stageDef.stage}
                        </span>
                        <span className="text-[11px] font-semibold leading-tight text-foreground">
                          {stageDef.stage} {stageDef.title}
                        </span>
                      </div>
                    </Link>
                  </td>
                )}

                {/* Work package */}
                <td className="border-r border-border/50 bg-card px-3 py-2.5 text-[11px] leading-snug text-foreground align-middle">
                  {row.label}
                </td>

                {/* Month cells */}
                {cols.map((col) => {
                  const inRange = row.bar
                    ? col.key >= row.bar.startKey && col.key <= row.bar.endKey
                    : false;
                  return (
                    <td
                      key={col.key}
                      className="relative border-r border-border/20 bg-card p-0 last:border-r-0"
                      style={{ height: "36px" }}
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

                {/* Status */}
                <td className="bg-card px-2 text-center align-middle">
                  <span
                    className="inline-flex h-4 w-4 rounded-full border-2"
                    style={{
                      backgroundColor:
                        row.statusDot === "done"
                          ? COLOR_DONE
                          : row.statusDot === "progress"
                            ? COLOR_PROGRESS
                            : "white",
                      borderColor:
                        row.statusDot === "done"
                          ? COLOR_DONE
                          : row.statusDot === "progress"
                            ? COLOR_PROGRESS
                            : "#d1d5db",
                    }}
                  />
                </td>
              </tr>
            ));
          })}
        </tbody>
      </table>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-5 border-t border-border/50 bg-surface px-4 py-2.5 text-[11px] text-muted-foreground">
        {[
          { color: COLOR_DONE, label: "Completed (all done + dated)" },
          { color: COLOR_PROGRESS, label: "In progress" },
          { color: COLOR_EMPTY, label: "Not started" },
        ].map(({ color, label }) => (
          <span key={label} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-8 rounded-sm"
              style={{ backgroundColor: color }}
            />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
