import { Calendar, CheckCircle2 } from "lucide-react";
import {
  DOI_STAGES,
  STAGE_GRADIENT,
  STAGE_SOFT_COLORS,
  STAGE_ACCENT_COLORS,
} from "@/data/doiData";
import { getStagePageData } from "@/data/doiStageData";
import { cn } from "@/lib/utils";

export interface DOIStageDates {
  startDate: string;
  endDate: string;
  checked?: Record<number, boolean>;
}

export type DOIPlan = Record<string, DOIStageDates>;

interface DOIPlannerProps {
  plan: DOIPlan;
  onChange: (plan: DOIPlan) => void;
  projectStart?: string;
  projectEnd?: string;
}

const INPUT_CLS =
  "h-8 w-full rounded border border-border bg-surface pl-7 pr-2 text-xs outline-none " +
  "focus:border-ring focus:ring-1 focus:ring-ring/30 transition-colors";

export function DOIPlanner({
  plan,
  onChange,
  projectStart,
  projectEnd,
}: DOIPlannerProps) {
  const update = (key: string, field: keyof DOIStageDates, val: string) => {
    onChange({ ...plan, [key]: { ...plan[key], [field]: val } });
  };

  const toggleWorkflow = (stageKey: string, workflowId: number) => {
    const current = plan[stageKey] ?? {
      startDate: "",
      endDate: "",
      checked: {},
    };
    onChange({
      ...plan,
      [stageKey]: {
        ...current,
        checked: {
          ...(current.checked ?? {}),
          [workflowId]: !(current.checked ?? {})[workflowId],
        },
      },
    });
  };

  const allDates = DOI_STAGES.flatMap((s) => [
    plan[s.key]?.startDate,
    plan[s.key]?.endDate,
  ]).filter(Boolean) as string[];

  const minMs = allDates.length
    ? Math.min(...allDates.map((d) => new Date(d).getTime()))
    : null;
  const maxMs = allDates.length
    ? Math.max(...allDates.map((d) => new Date(d).getTime()))
    : null;
  const spanMs = minMs && maxMs ? maxMs - minMs || 1 : null;

  return (
    <div className="space-y-5">
      {(projectStart || projectEnd) && (
        <p className="text-xs text-muted-foreground">
          Project window:{" "}
          {projectStart && (
            <span className="font-semibold text-foreground">
              {projectStart}
            </span>
          )}
          {projectStart && projectEnd && " → "}
          {projectEnd && (
            <span className="font-semibold text-foreground">{projectEnd}</span>
          )}
          . Set stage dates and complete workflows within this range.
        </p>
      )}

      <div className="space-y-4">
        {DOI_STAGES.map((stage) => {
          const grad = STAGE_GRADIENT[stage.accent];
          const soft = STAGE_SOFT_COLORS[stage.accent];
          const accent = STAGE_ACCENT_COLORS[stage.accent];
          const dates = plan[stage.key] ?? {
            startDate: "",
            endDate: "",
            checked: {},
          };
          const filled = dates.startDate && dates.endDate;
          const workflows = getStagePageData(stage.key)?.workPackages ?? [];
          const checkedCount = workflows.filter(
            (wp) => dates.checked?.[wp.id]
          ).length;

          return (
            <div
              key={stage.key}
              className={cn(
                "relative overflow-hidden rounded-2xl border bg-card shadow-card",
                filled
                  ? "border-rag-green/30"
                  : "border-border hover:border-brand/20"
              )}
            >
              <div className={cn("h-1 w-full bg-gradient-to-r", grad)} />

              <div className="border-b border-border px-4 py-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                        accent
                      )}
                    >
                      {stage.stage}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground">
                        {stage.title}
                      </div>
                      <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {stage.subtitle}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {filled ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rag-green/30 bg-rag-green/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" /> Planned
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium",
                              soft
                            )}
                          >
                            Set dates
                          </span>
                        )}
                        <span className="text-[11px] text-muted-foreground">
                          {checkedCount}/{workflows.length} workflows complete
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:w-[360px]">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Start
                      </label>
                      <div className="relative">
                        <Calendar className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
                        <input
                          type="date"
                          value={dates.startDate}
                          min={projectStart}
                          max={projectEnd}
                          onChange={(e) => {
                            update(stage.key, "startDate", e.target.value);
                            if (
                              dates.endDate &&
                              e.target.value > dates.endDate
                            ) {
                              update(stage.key, "endDate", "");
                            }
                          }}
                          className={INPUT_CLS}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        End
                      </label>
                      <div className="relative">
                        <Calendar className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
                        <input
                          type="date"
                          value={dates.endDate}
                          min={dates.startDate || projectStart}
                          max={projectEnd}
                          disabled={!dates.startDate}
                          onChange={(e) =>
                            update(stage.key, "endDate", e.target.value)
                          }
                          className={
                            INPUT_CLS +
                            (!dates.startDate
                              ? " opacity-40 cursor-not-allowed"
                              : "")
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-4 py-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Workflows
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Tick completed workflow items for this DOI stage.
                    </p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-border">
                  <div className="grid grid-cols-[64px_minmax(0,1fr)_90px] bg-surface text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <div className="border-r border-border px-3 py-2">
                      S.No.
                    </div>
                    <div className="border-r border-border px-3 py-2">
                      Workflow
                    </div>
                    <div className="px-3 py-2 text-center">Status</div>
                  </div>

                  {workflows.map((workflow, index) => {
                    const checked = !!dates.checked?.[workflow.id];
                    return (
                      <label
                        key={workflow.id}
                        className={cn(
                          "grid cursor-pointer grid-cols-[64px_minmax(0,1fr)_90px] border-t border-border bg-card transition-colors",
                          checked ? "bg-rag-green/5" : "hover:bg-muted/30"
                        )}
                      >
                        <div className="border-r border-border px-3 py-3 text-sm text-foreground">
                          {index + 1}
                        </div>
                        <div className="border-r border-border px-3 py-3 text-sm leading-relaxed text-foreground">
                          {workflow.label}
                        </div>
                        <div className="flex items-center justify-center px-3 py-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleWorkflow(stage.key, workflow.id)
                            }
                            className="h-4 w-4 rounded border-border text-brand focus:ring-ring/30"
                          />
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {spanMs && (
        <div className="mt-2">
          <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Stage Timeline
          </div>
          <div className="relative h-5 overflow-hidden rounded-full bg-muted">
            {DOI_STAGES.map((stage) => {
              const dates = plan[stage.key];
              if (!dates?.startDate || !dates?.endDate || !minMs || !spanMs) {
                return null;
              }
              const left =
                ((new Date(dates.startDate).getTime() - minMs) / spanMs) * 100;
              const width =
                ((new Date(dates.endDate).getTime() -
                  new Date(dates.startDate).getTime()) /
                  spanMs) *
                100;
              const grad = STAGE_GRADIENT[stage.accent];
              return (
                <div
                  key={stage.key}
                  title={`${stage.title}: ${dates.startDate} → ${dates.endDate}`}
                  className={cn(
                    "absolute top-0.5 bottom-0.5 rounded-full bg-gradient-to-r opacity-80",
                    grad
                  )}
                  style={{ left: `${left}%`, width: `${Math.max(width, 1)}%` }}
                />
              );
            })}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
            {minMs && (
              <span>
                {new Date(minMs).toLocaleDateString(undefined, {
                  month: "short",
                  year: "numeric",
                })}
              </span>
            )}
            {maxMs && (
              <span>
                {new Date(maxMs).toLocaleDateString(undefined, {
                  month: "short",
                  year: "numeric",
                })}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
