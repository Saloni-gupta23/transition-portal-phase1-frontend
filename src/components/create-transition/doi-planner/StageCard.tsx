// components/create-transition/doi-planner/StageCard.tsx

import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  STAGE_GRADIENT,
  STAGE_SOFT_COLORS,
  STAGE_ACCENT_COLORS,
  type DOIStage,
} from "@/data/doiData";
import { getStagePageData } from "@/data/doiStageData";
import type { DOIStageDates } from "./types";
import { deriveStageStart, deriveStageEnd } from "./utils";
import { WorkflowRow } from "./WorkflowRow";

interface StageCardProps {
  stage: DOIStage;
  stageIndex: number;
  dates: DOIStageDates;
  /** End date of the previous DOI stage — null for DOI-1 */
  prevStageEnd: string | null;
  projectStart?: string;
  projectEnd?: string;
  onToggleWorkflow: (workflowId: number) => void;
  onUpdateWorkflowDate: (
    workflowId: number,
    field: "startDate" | "endDate",
    val: string
  ) => void;
}

export function StageCard({
  stage,
  stageIndex,
  dates,
  prevStageEnd,
  projectStart,
  projectEnd,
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
  const filled = !!derivedStart && !!derivedEnd;

  const checkedCount = workflows.filter((wp) => dates.checked?.[wp.id]).length;

  // DOI-1 is always unlocked. Every other stage requires the previous stage
  // to have a derived end date before any workflow inputs are enabled.
  const stageUnlocked = stageIndex === 0 || !!prevStageEnd;

  // Effective minimum start date for this stage (used for first workflow)
  const minDateForStage = prevStageEnd ?? projectStart ?? "";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-card shadow-card",
        filled ? "border-rag-green/30" : "border-border hover:border-brand/20"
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
                {!stageUnlocked ? (
                  <span className="inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    🔒 Complete DOI {stageIndex} first
                  </span>
                ) : filled ? (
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
                    Set workflow dates below
                  </span>
                )}
                <span className="text-[11px] text-muted-foreground">
                  {checkedCount}/{workflows.length} workflows complete
                </span>
                {prevStageEnd && (
                  <span className="text-[10px] text-muted-foreground/60 italic">
                    · starts after DOI {stageIndex} ends ({prevStageEnd})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: read-only stage dates */}
          <div className="grid gap-3 sm:grid-cols-2 lg:w-[360px]">
            <div>
              <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Stage Start
                <span className="ml-1 normal-case font-normal text-muted-foreground/60">
                  (auto)
                </span>
              </label>
              <div className="flex h-7 w-full items-center rounded border border-border bg-muted/40 px-2 text-[11px] text-foreground select-none">
                {derivedStart || (
                  <span className="text-muted-foreground/50 italic">
                    from first workflow
                  </span>
                )}
              </div>
            </div>
            <div>
              <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Stage End
                <span className="ml-1 normal-case font-normal text-muted-foreground/60">
                  (auto)
                </span>
              </label>
              <div className="flex h-7 w-full items-center rounded border border-border bg-muted/40 px-2 text-[11px] text-foreground select-none">
                {derivedEnd || (
                  <span className="text-muted-foreground/50 italic">
                    from last workflow
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Workflows table */}
      <div className="px-4 py-4">
        <div className="mb-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Workflows
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Set start/end dates per workflow — stage dates update automatically.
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
                const wfDates = dates.workflowDates?.[workflow.id] ?? {
                  startDate: "",
                  endDate: "",
                };

                // Previous workflow's end date (null for the first workflow)
                const prevWorkflowId =
                  index > 0 ? workflows[index - 1].id : null;
                const prevWorkflowEndDate = prevWorkflowId
                  ? (dates.workflowDates?.[prevWorkflowId]?.endDate ?? null)
                  : null;

                return (
                  <WorkflowRow
                    key={workflow.id}
                    workflow={workflow}
                    index={index}
                    isFirst={index === 0}
                    isLast={index === workflows.length - 1}
                    checked={!!dates.checked?.[workflow.id]}
                    wfDates={wfDates}
                    wfMinStart={minDateForStage}
                    projectEnd={projectEnd}
                    prevWorkflowEndDate={prevWorkflowEndDate}
                    stageUnlocked={stageUnlocked}
                    onStartChange={(val) => {
                      onUpdateWorkflowDate(workflow.id, "startDate", val);
                      // Clear end if new start is after current end
                      if (wfDates.endDate && val > wfDates.endDate) {
                        onUpdateWorkflowDate(workflow.id, "endDate", "");
                      }
                    }}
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
