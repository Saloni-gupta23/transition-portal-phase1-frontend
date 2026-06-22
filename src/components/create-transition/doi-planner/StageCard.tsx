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
                DOI {stage.stage} - {stage.title}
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
                    Set workflow dates below
                  </span>
                )}
                <span className="text-[11px] text-muted-foreground">
                  {checkedCount}/{workflows.length} workflows complete
                </span>
              </div>
            </div>
          </div>

          {/* Right: read-only derived stage dates */}
          <div className="grid gap-3 sm:grid-cols-2 lg:w-[360px]">
            <div>
              <label className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Start Date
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
                End Date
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
