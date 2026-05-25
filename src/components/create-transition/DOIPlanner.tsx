import { useEffect } from "react";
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
  workflowDates?: Record<number, { startDate: string; endDate: string }>;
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

const DATE_CLS =
  "h-7 w-full rounded border border-border bg-card px-2 text-xs outline-none " +
  "focus:border-ring focus:ring-1 focus:ring-ring/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

export function DOIPlanner({
  plan,
  onChange,
  projectStart,
  projectEnd,
}: DOIPlannerProps) {
  // Auto-map DOI-1 start date from projectStart
  useEffect(() => {
    if (!projectStart) return;
    const stage1Key = "strategic-planning";
    const current = plan[stage1Key];
    if (!current?.startDate) {
      onChange({
        ...plan,
        [stage1Key]: {
          startDate: projectStart,
          endDate: current?.endDate ?? "",
          checked: current?.checked ?? {},
          workflowDates: current?.workflowDates ?? {},
        },
      });
    }
  }, [projectStart]);

  const updateStage = (
    key: string,
    field: keyof DOIStageDates,
    val: string
  ) => {
    const updated = { ...plan, [key]: { ...plan[key], [field]: val } };
    // When stage start date is set, auto-fill any workflow start dates that are empty
    if (field === "startDate" && val) {
      const wfDates = updated[key].workflowDates ?? {};
      const newWfDates = { ...wfDates };
      const workflows = getStagePageData(key)?.workPackages ?? [];
      workflows.forEach((wp) => {
        if (!newWfDates[wp.id]?.startDate) {
          newWfDates[wp.id] = {
            startDate: val,
            endDate: newWfDates[wp.id]?.endDate ?? "",
          };
        }
      });
      updated[key] = { ...updated[key], workflowDates: newWfDates };
    }
    onChange(updated);
  };

  const toggleWorkflow = (stageKey: string, workflowId: number) => {
    const current = plan[stageKey] ?? {
      startDate: "",
      endDate: "",
      checked: {},
      workflowDates: {},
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

  const updateWorkflowDate = (
    stageKey: string,
    workflowId: number,
    field: "startDate" | "endDate",
    val: string
  ) => {
    const current = plan[stageKey] ?? {
      startDate: "",
      endDate: "",
      checked: {},
      workflowDates: {},
    };
    const existingDates = current.workflowDates ?? {};
    onChange({
      ...plan,
      [stageKey]: {
        ...current,
        workflowDates: {
          ...existingDates,
          [workflowId]: {
            startDate:
              field === "startDate"
                ? val
                : (existingDates[workflowId]?.startDate ?? ""),
            endDate:
              field === "endDate"
                ? val
                : (existingDates[workflowId]?.endDate ?? ""),
          },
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
      {/* project window info removed */}

      <div className="space-y-4">
        {DOI_STAGES.map((stage) => {
          const grad = STAGE_GRADIENT[stage.accent];
          const soft = STAGE_SOFT_COLORS[stage.accent];
          const accent = STAGE_ACCENT_COLORS[stage.accent];
          const dates = plan[stage.key] ?? {
            startDate: "",
            endDate: "",
            checked: {},
            workflowDates: {},
          };
          const filled = dates.startDate && dates.endDate;
          const workflows = getStagePageData(stage.key)?.workPackages ?? [];
          const checkedCount = workflows.filter(
            (wp) => dates.checked?.[wp.id]
          ).length;
          const isDOI1 = stage.key === "strategic-planning";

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

              {/* Stage header with stage-level start/end */}
              <div className="border-b border-border px-4 py-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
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
                          <span className="inline-flex items-center gap-1 rounded-full border border-rag-green/30 bg-rag-green/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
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

                  {/* Stage-level start/end dates */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:w-[360px]">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Stage Start{" "}
                        {isDOI1 && projectStart && (
                          <span className="text-brand-deep">(auto)</span>
                        )}
                      </label>
                      <div className="relative">
                        <Calendar className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
                        <input
                          type="date"
                          value={dates.startDate}
                          min={projectStart}
                          max={projectEnd}
                          onChange={(e) => {
                            updateStage(stage.key, "startDate", e.target.value);
                            if (dates.endDate && e.target.value > dates.endDate)
                              updateStage(stage.key, "endDate", "");
                          }}
                          className={INPUT_CLS}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Stage End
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
                            updateStage(stage.key, "endDate", e.target.value)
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

              {/* Workflows table with per-workflow start/end dates */}
              <div className="px-4 py-4">
                <div className="mb-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Workflows
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Set start/end dates and tick completed items.
                  </p>
                </div>
                <div className="overflow-hidden rounded-xl border border-border">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-surface">
                        <th className="w-[52px] border-r border-border px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          S.No.
                        </th>
                        <th className="border-r border-border px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Workflow
                        </th>
                        <th className="w-[140px] border-r border-border px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Start Date
                        </th>
                        <th className="w-[140px] border-r border-border px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          End Date
                        </th>
                        <th className="w-[70px] px-3 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Done
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {workflows.map((workflow, index) => {
                        const checked = !!dates.checked?.[workflow.id];
                        const wfDates = dates.workflowDates?.[workflow.id] ?? {
                          startDate: "",
                          endDate: "",
                        };
                        return (
                          <tr
                            key={workflow.id}
                            className={cn(
                              "border-t border-border transition-colors",
                              checked
                                ? "bg-rag-green/5"
                                : "bg-card hover:bg-muted/20"
                            )}
                          >
                            <td className="border-r border-border px-3 py-2.5 text-sm text-muted-foreground">
                              {index + 1}
                            </td>
                            <td className="border-r border-border px-3 py-2.5">
                              <span
                                className={cn(
                                  "text-sm leading-relaxed",
                                  checked
                                    ? "text-muted-foreground line-through"
                                    : "text-foreground"
                                )}
                              >
                                {workflow.label}
                              </span>
                            </td>
                            {/* Workflow start date */}
                            <td className="border-r border-border px-3 py-2">
                              <input
                                type="date"
                                value={wfDates.startDate}
                                min={dates.startDate || projectStart}
                                max={dates.endDate || projectEnd}
                                onChange={(e) => {
                                  updateWorkflowDate(
                                    stage.key,
                                    workflow.id,
                                    "startDate",
                                    e.target.value
                                  );
                                  if (
                                    wfDates.endDate &&
                                    e.target.value > wfDates.endDate
                                  ) {
                                    updateWorkflowDate(
                                      stage.key,
                                      workflow.id,
                                      "endDate",
                                      ""
                                    );
                                  }
                                }}
                                className={DATE_CLS}
                              />
                            </td>
                            {/* Workflow end date */}
                            <td className="border-r border-border px-3 py-2">
                              <input
                                type="date"
                                value={wfDates.endDate}
                                min={
                                  wfDates.startDate ||
                                  dates.startDate ||
                                  projectStart
                                }
                                max={dates.endDate || projectEnd}
                                disabled={!wfDates.startDate}
                                onChange={(e) =>
                                  updateWorkflowDate(
                                    stage.key,
                                    workflow.id,
                                    "endDate",
                                    e.target.value
                                  )
                                }
                                className={DATE_CLS}
                              />
                            </td>
                            {/* Checkbox */}
                            <td className="px-3 py-2 text-center">
                              <div className="flex items-center justify-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleWorkflow(stage.key, workflow.id)
                                  }
                                  className={cn(
                                    "flex h-5 w-5 items-center justify-center rounded border-2 transition-all",
                                    checked
                                      ? "border-rag-green bg-rag-green text-white"
                                      : "border-border bg-card hover:border-brand"
                                  )}
                                >
                                  {checked && (
                                    <svg
                                      className="h-3 w-3"
                                      viewBox="0 0 12 12"
                                      fill="none"
                                    >
                                      <path
                                        d="M2 6l3 3 5-5"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      />
                                    </svg>
                                  )}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Timeline bar */}
      {spanMs && (
        <div className="mt-2">
          <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Stage Timeline
          </div>
          <div className="relative h-5 overflow-hidden rounded-full bg-muted">
            {DOI_STAGES.map((stage) => {
              const d = plan[stage.key];
              if (!d?.startDate || !d?.endDate || !minMs || !spanMs)
                return null;
              const left =
                ((new Date(d.startDate).getTime() - minMs) / spanMs) * 100;
              const width =
                ((new Date(d.endDate).getTime() -
                  new Date(d.startDate).getTime()) /
                  spanMs) *
                100;
              return (
                <div
                  key={stage.key}
                  title={`${stage.title}: ${d.startDate} → ${d.endDate}`}
                  className={cn(
                    "absolute top-0.5 bottom-0.5 rounded-full bg-gradient-to-r opacity-80",
                    STAGE_GRADIENT[stage.accent]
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
