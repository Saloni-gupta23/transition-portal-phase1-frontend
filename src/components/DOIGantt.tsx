import { Link } from "@tanstack/react-router";
import { DOI_STAGES, STAGE_GRADIENT } from "@/data/doiData";
import { StatusDot } from "@/components/ui-kit";
import { cn } from "@/lib/utils";
import type { ApiDOIStage } from "@/services/doiService";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const BRAND_TEAL = "#34a8b2";

interface DOIGanttProps {
  project: {
    id: string;
    plannedStart?: string;
    [key: string]: any;
  };
  doiStages: ApiDOIStage[];
}

// Convert a date string to a 0-11 month index
function dateToMonth(dateStr: string | null | undefined): number {
  if (!dateStr) return 0;
  return new Date(dateStr).getMonth();
}

function dateToMonthEnd(
  dateStr: string | null | undefined,
  fallbackStart: number
): number {
  if (!dateStr) return Math.min(fallbackStart + 1, 12);
  return Math.min(new Date(dateStr).getMonth() + 1, 12);
}

export function DOIGantt({ project, doiStages }: DOIGanttProps) {
  if (!doiStages || doiStages.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
        No DOI stage data available yet.
      </div>
    );
  }

  // Build rows: one row per workflow across all stages
  const rows: Array<{
    stage: (typeof DOI_STAGES)[0];
    apiStage: ApiDOIStage;
    workflowLabel: string;
    workflowSeq: number;
    isCompleted: boolean;
    startMonth: number;
    endMonth: number;
  }> = [];

  for (const apiStage of doiStages) {
    const stageDef = DOI_STAGES.find((s) => s.key === apiStage.stage_key);
    if (!stageDef) continue;

    const startMonth = dateToMonth(apiStage.start_date);
    const endMonth = dateToMonthEnd(apiStage.end_date, startMonth);

    if (apiStage.workflows.length === 0) {
      // Show the stage itself as a row even without workflows
      rows.push({
        stage: stageDef,
        apiStage,
        workflowLabel: stageDef.title,
        workflowSeq: 0,
        isCompleted: apiStage.is_submitted,
        startMonth,
        endMonth,
      });
    } else {
      for (const wf of apiStage.workflows) {
        rows.push({
          stage: stageDef,
          apiStage,
          workflowLabel: wf.workflow_label,
          workflowSeq: wf.workflow_seq,
          isCompleted: wf.is_completed,
          startMonth,
          endMonth,
        });
      }
    }
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
        No workflow data available. Add dates to DOI stages to see the Gantt
        chart.
      </div>
    );
  }

  // Group rows by stage for rowspan
  type GroupedRow = {
    stage: (typeof DOI_STAGES)[0];
    apiStage: ApiDOIStage;
    workflows: typeof rows;
  };
  const grouped: GroupedRow[] = [];
  for (const row of rows) {
    const last = grouped[grouped.length - 1];
    if (last && last.stage.key === row.stage.key) {
      last.workflows.push(row);
    } else {
      grouped.push({
        stage: row.stage,
        apiStage: row.apiStage,
        workflows: [row],
      });
    }
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="min-w-[860px] w-full border-collapse text-[11px]">
        <thead>
          <tr>
            <th
              className="w-[150px] border-r border-white/20 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRAND_TEAL }}
            >
              DOI Stage
            </th>
            <th
              className="w-[220px] border-r border-white/20 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRAND_TEAL }}
            >
              Workflow
            </th>
            {MONTHS.map((m) => (
              <th
                key={m}
                className="border-r border-white/20 px-0 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-white last:border-r-0"
                style={{ backgroundColor: BRAND_TEAL }}
              >
                {m}
              </th>
            ))}
            <th
              className="w-[44px] px-2 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRAND_TEAL }}
            >
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {grouped.map(({ stage, apiStage, workflows }) => {
            const isCurrent = stage.stage === project.currentDOI;
            const isComplete = stage.stage < project.currentDOI;
            const grad = STAGE_GRADIENT[stage.accent];

            return workflows.map((row, wIdx) => (
              <tr
                key={`${stage.key}-${row.workflowSeq}`}
                className="border-t border-border/50 transition-colors hover:bg-muted/20"
              >
                {/* Stage cell — only on first workflow row */}
                {wIdx === 0 && (
                  <td
                    rowSpan={workflows.length}
                    className="align-middle border-r border-border/50 bg-card p-0"
                  >
                    <Link
                      to="/projects/$id/doi/$stage"
                      params={{ id: project.id, stage: stage.key }}
                      className="group relative flex h-full min-h-[36px] flex-col justify-center px-3 py-2.5 transition-colors hover:bg-muted/40"
                    >
                      <div
                        className={cn(
                          "absolute left-0 top-0 bottom-0 w-[3px] bg-gradient-to-b",
                          grad
                        )}
                      />
                      <div className="pl-2 flex items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                            isCurrent
                              ? `bg-gradient-to-br ${grad} text-white`
                              : isComplete
                                ? "text-white"
                                : "bg-muted text-muted-foreground"
                          )}
                          style={
                            isComplete && !isCurrent
                              ? { backgroundColor: BRAND_TEAL }
                              : undefined
                          }
                        >
                          {isComplete ? "✓" : stage.stage}
                        </span>
                        <span
                          className={cn(
                            "text-[11px] font-semibold leading-tight transition-colors group-hover:text-brand-deep",
                            isCurrent
                              ? "text-foreground"
                              : "text-muted-foreground"
                          )}
                        >
                          {stage.title}
                        </span>
                      </div>
                      {apiStage.start_date && (
                        <div className="pl-2 mt-1 text-[10px] text-muted-foreground">
                          {apiStage.start_date} → {apiStage.end_date ?? "?"}
                        </div>
                      )}
                    </Link>
                  </td>
                )}

                {/* Workflow label */}
                <td className="border-r border-border/50 bg-card px-3 py-2 text-[11px] leading-snug text-foreground">
                  {row.workflowLabel}
                </td>

                {/* Month bars */}
                {Array.from({ length: 12 }).map((_, m) => {
                  const inRange = apiStage.start_date
                    ? m >= row.startMonth && m < row.endMonth
                    : false;
                  const color = row.isCompleted
                    ? "#34a8b2"
                    : isCurrent
                      ? "#34a8b280"
                      : "#d1d5db";

                  return (
                    <td
                      key={m}
                      className="relative h-8 border-r border-border/30 bg-card p-0 last:border-r-0"
                    >
                      {inRange && (
                        <div
                          className="absolute inset-x-0.5 inset-y-1.5 rounded-sm"
                          style={{ backgroundColor: color }}
                        />
                      )}
                    </td>
                  );
                })}

                {/* Status dot */}
                <td className="bg-card px-1 text-center align-middle">
                  <div className="flex justify-center">
                    <StatusDot
                      status={
                        row.isCompleted
                          ? "green"
                          : isCurrent
                            ? "amber"
                            : "white"
                      }
                    />
                  </div>
                </td>
              </tr>
            ));
          })}
        </tbody>
      </table>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 border-t border-border/50 bg-surface px-3 py-2.5 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status="green" /> Completed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status="amber" /> In progress
        </span>
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status="white" /> Not started
        </span>
      </div>
    </div>
  );
}
