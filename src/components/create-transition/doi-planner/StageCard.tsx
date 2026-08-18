import { AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { isEndBeforeStart } from "@/lib/dateRange";
import {
  STAGE_GRADIENT,
  STAGE_SOFT_COLORS,
  STAGE_ACCENT_COLORS,
  type DOIStage,
} from "@/data/doiData";
import { getStagePageData } from "@/data/doiStageData";
import { DoiBadgeCell } from "@/components/projects/TickCell";
import type { RagValue } from "@/components/projects/RagColorPopup";
import type { DOIStageDates } from "./types";
import { deriveStageStart, deriveStageEnd } from "./utils";
import { WorkflowRow } from "./WorkflowRow";

interface StageCardProps {
  stage: DOIStage;
  stageIndex: number;
  dates: DOIStageDates;
  /** When provided, the DOI status circle is shown and editable */
  onSetBadgeColor?: (color: RagValue) => void;
  onToggleWorkflow: (workflowId: number) => void;
  onUpdateWorkflowDate: (
    workflowId: number,
    field: "startDate" | "endDate",
    val: string,
  ) => void;
}

export function StageCard({
  stage,
  stageIndex,
  dates,
  onSetBadgeColor,
  onToggleWorkflow,
  onUpdateWorkflowDate,
}: StageCardProps) {
  const grad = STAGE_GRADIENT[stage.accent];
  const soft = STAGE_SOFT_COLORS[stage.accent];
  const accent = STAGE_ACCENT_COLORS[stage.accent];

  const workflows = getStagePageData(stage.key)?.workPackages ?? [];
  const workflowIds = workflows.map((w) => w.id);

  const derivedStart = deriveStageStart(dates.workflowDates, workflowIds);
  const derivedEnd = deriveStageEnd(dates.workflowDates, workflowIds);
  const stageRangeInvalid = isEndBeforeStart(derivedStart, derivedEnd);
  const invalidWorkflows = workflowIds.filter((id) =>
    isEndBeforeStart(
      dates.workflowDates?.[id]?.startDate,
      dates.workflowDates?.[id]?.endDate,
    ),
  ).length;
  const hasDateError = stageRangeInvalid || invalidWorkflows > 0;
  const filled = !!derivedStart && !!derivedEnd && !hasDateError;

  const checkedCount = workflows.filter((wp) => dates.checked?.[wp.id]).length;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-card shadow-card",
        hasDateError
          ? "border-rag-red/50"
          : filled
            ? "border-rag-green/30"
            : "border-border hover:border-brand/20",
      )}
    >
      <div className={cn("h-1 w-full bg-gradient-to-r", grad)} />

      {/* Stage header */}
      <div className="border-b border-border px-4 py-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          {/* Left: badge + title + status */}
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                accent,
              )}
            >
              {stage.stage}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-foreground">
                DOI {stage.stage} - {stage.title}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {hasDateError ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-rag-red/30 bg-rag-red/10 px-2 py-0.5 text-[10px] font-medium text-rag-red">
                    <AlertCircle className="h-3 w-3" /> Date order issue
                  </span>
                ) : filled ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-rag-green/30 bg-rag-green/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" /> Planned
                  </span>
                ) : (
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium",
                      soft,
                    )}
                  >
                    Set workflow dates below
                  </span>
                )}
                <span className="text-[11px] text-muted-foreground">
                  {checkedCount}/{workflows.length} workflows complete
                </span>

                {/* DOI status — mirrored to the Gantt STATUS column on save */}
                {onSetBadgeColor && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Status
                    </span>
                    <DoiBadgeCell
                      checked
                      badgeColor={dates.badgeColor ?? null}
                      editable
                      onSetColor={onSetBadgeColor}
                    />
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: read-only derived stage dates */}
          <div className="grid gap-3 sm:grid-cols-2 lg:w-[360px]">
            <div>
              <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Start Date
              </label>
              <div
                className={cn(
                  "flex h-7 w-full items-center rounded border px-2 text-[11px] select-none",
                  stageRangeInvalid
                    ? "border-rag-red bg-rag-red/5 text-rag-red"
                    : "border-border bg-muted/40 text-foreground",
                )}
              >
                {derivedStart || (
                  <span className="text-muted-foreground/50 italic">
                    from first workflow
                  </span>
                )}
              </div>
            </div>
            <div>
              <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                End Date
              </label>
              <div
                className={cn(
                  "flex h-7 w-full items-center rounded border px-2 text-[11px] select-none",
                  stageRangeInvalid
                    ? "border-rag-red bg-rag-red/5 text-rag-red"
                    : "border-border bg-muted/40 text-foreground",
                )}
              >
                {derivedEnd || (
                  <span className="text-muted-foreground/50 italic">
                    from last workflow
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {hasDateError && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-rag-red/30 bg-rag-red/5 px-3 py-2 text-[11px] leading-relaxed text-rag-red">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              {invalidWorkflows > 0 && (
                <>
                  {invalidWorkflows} workflow
                  {invalidWorkflows > 1 ? "s have an" : " has an"} end date
                  before its start date.
                </>
              )}
              {invalidWorkflows > 0 && stageRangeInvalid && " "}
              {stageRangeInvalid && (
                <>
                  The stage runs {derivedStart} → {derivedEnd}, which ends
                  before it starts. The stage starts on the first workflow's
                  start date, so move that workflow earlier or extend a later
                  workflow's end date.
                </>
              )}{" "}
              This stage cannot be saved until the dates are fixed.
            </span>
          </div>
        )}
      </div>

      {/* Workflows table */}
      <div className="px-4 py-4">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Workflows
          <span className="ml-2 font-normal text-muted-foreground/60 normal-case">
            — all dates are flexible
          </span>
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
                const wfDates = dates.workflowDates?.[workflow.id] ?? {
                  startDate: "",
                  endDate: "",
                };
                return (
                  <WorkflowRow
                    key={workflow.id}
                    workflow={workflow}
                    index={index}
                    checked={!!dates.checked?.[workflow.id]}
                    wfDates={wfDates}
                    onStartChange={(val) =>
                      onUpdateWorkflowDate(workflow.id, "startDate", val)
                    }
                    onEndChange={(val) =>
                      onUpdateWorkflowDate(workflow.id, "endDate", val)
                    }
                    onToggle={() => onToggleWorkflow(workflow.id)}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
