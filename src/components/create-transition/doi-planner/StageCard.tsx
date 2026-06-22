// components/create-transition/doi-planner/StageCard.tsx
import { CheckCircle2, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  STAGE_GRADIENT,
  STAGE_SOFT_COLORS,
  STAGE_ACCENT_COLORS,
  type DOIStage,
} from "@/data/doiData";
import { getStagePageData } from "@/data/doiStageData";
import type { DOIStageDates } from "./types";
import {
  deriveStageStart,
  deriveStageEnd,
  getDoi4WorkflowConstraints,
} from "./utils";
import { WorkflowRow } from "./WorkflowRow";

interface StageCardProps {
  stage: DOIStage;
  stageIndex: number;
  dates: DOIStageDates;
  /** End date of DOI 1 (used to unlock DOI 3) */
  doi1End: string | null;
  /** End date of DOI 2 (used to unlock DOI 3) */
  doi2End: string | null;
  /** Whether DOI 1 is milestone-complete (all wf checked + dated) */
  doi1MilestoneComplete: boolean;
  /** Whether DOI 2 is milestone-complete */
  doi2MilestoneComplete: boolean;
  /** End date of the immediately preceding stage (DOI 3→4, 4→5) */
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
  doi1End,
  doi2End,
  doi1MilestoneComplete,
  doi2MilestoneComplete,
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
  const filled = !!derivedStart && (stage.key === "monitoring" || !!derivedEnd);

  const checkedCount = workflows.filter((wp) => dates.checked?.[wp.id]).length;

  // ── Per-stage unlock logic ─────────────────────────────────────────────
  // DOI 1: always unlocked
  // DOI 2: always unlocked (parallel with DOI 1)
  // DOI 3: unlocked only when BOTH DOI 1 and DOI 2 are milestone-complete
  // DOI 4: unlocked when DOI 3 has an end date
  // DOI 5: unlocked when DOI 4 has an end date
  let stageUnlocked = false;
  let lockReason = "";

  if (stage.stage === 1) {
    stageUnlocked = true;
  } else if (stage.stage === 2) {
    stageUnlocked = true; // parallel with DOI 1
  } else if (stage.stage === 3) {
    stageUnlocked = doi1MilestoneComplete && doi2MilestoneComplete;
    if (!stageUnlocked) {
      if (!doi1MilestoneComplete && !doi2MilestoneComplete) {
        lockReason = "DOI 1 and DOI 2 must reach milestone-complete first";
      } else if (!doi1MilestoneComplete) {
        lockReason = "DOI 1 must reach milestone-complete first";
      } else {
        lockReason = "DOI 2 must reach milestone-complete first";
      }
    }
  } else if (stage.stage === 4) {
    stageUnlocked = !!prevStageEnd;
    if (!stageUnlocked) lockReason = "DOI 3 must be completed first";
  } else if (stage.stage === 5) {
    stageUnlocked = !!prevStageEnd;
    if (!stageUnlocked) lockReason = "DOI 4 must be completed first";
  }

  // ── Minimum start date for each stage ─────────────────────────────────
  // DOI 1: project start (or free)
  // DOI 2: same as DOI 1 start date or free
  // DOI 3: the later of doi1End and doi2End
  // DOI 4: doi3End
  // DOI 5: doi4End (prevStageEnd)
  let minDateForStage = projectStart ?? "";
  if (stage.stage === 2) {
    minDateForStage = ""; // DOI 2 workflows are completely flexible
  } else if (stage.stage === 3) {
    const candidates = [doi1End, doi2End].filter(Boolean) as string[];
    minDateForStage =
      candidates.length > 0
        ? candidates.reduce((latest, d) => (d > latest ? d : latest))
        : "";
  } else if (stage.stage === 4 || stage.stage === 5) {
    minDateForStage = prevStageEnd ?? "";
  }

  // DOI 5: monitoring has no end date
  const isMonitoring = stage.stage === 5;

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

              {/* Parallel note for DOI 1 & 2 */}
              {(stage.stage === 1 || stage.stage === 2) && (
                <div className="mt-1 text-[10px] text-brand-deep font-medium">
                  {stage.stage === 1
                    ? "DOI 1 and DOI 2 run in parallel"
                    : "Runs in parallel with DOI 1"}
                </div>
              )}

              {/* Monitoring note */}
              {isMonitoring && (
                <div className="mt-1 text-[10px] text-rag-green font-medium">
                  Monitoring is ongoing — no end date required
                </div>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-2">
                {!stageUnlocked ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    <Lock className="h-2.5 w-2.5" />
                    {lockReason}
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
                    {isMonitoring
                      ? "Set start date below"
                      : "Set workflow dates below"}
                  </span>
                )}
                <span className="text-[11px] text-muted-foreground">
                  {checkedCount}/{workflows.length} workflows complete
                </span>
                {stage.stage === 3 && minDateForStage && (
                  <span className="text-[10px] text-muted-foreground/60 italic">
                    · starts after {minDateForStage}
                  </span>
                )}
                {(stage.stage === 4 || stage.stage === 5) && prevStageEnd && (
                  <span className="text-[10px] text-muted-foreground/60 italic">
                    · starts after DOI {stage.stage - 1} ends ({prevStageEnd})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right: read-only stage dates */}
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
                {isMonitoring ? (
                  <span className="text-muted-foreground/60 italic">
                    Ongoing
                  </span>
                ) : derivedEnd ? (
                  derivedEnd
                ) : (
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
          {stageUnlocked && stage.stage !== 4 && (
            <span className="ml-2 font-normal text-muted-foreground/60 normal-case">
              — workflows can run in parallel
            </span>
          )}
          {stageUnlocked && stage.stage === 4 && (
            <span className="ml-2 font-normal text-muted-foreground/60 normal-case">
              — WF 1–3 share dates; WF 4 starts after WF 1–3; WF 5 can overlap
              WF 4
            </span>
          )}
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

                // ── DOI 4 special date constraints ──────────────────────
                let sharedStartDate: string | undefined = undefined;
                let sharedEndDate: string | undefined = undefined;
                let wfMinEnd: string | undefined = undefined;

                if (stage.stage === 4) {
                  const wf1Dates = dates.workflowDates?.[1] ?? {
                    startDate: "",
                    endDate: "",
                  };

                  if (workflow.id <= 3) {
                    // WF 1-3 share start/end with WF 1
                    if (workflow.id === 1) {
                      // WF 1 is the "master" — editable
                      sharedStartDate = undefined;
                      sharedEndDate = undefined;
                    } else {
                      // WF 2 and WF 3 mirror WF 1 dates
                      sharedStartDate = wf1Dates.startDate;
                      sharedEndDate = wf1Dates.endDate;
                    }
                  } else {
                    // WF 4–7: get constraints from getDoi4WorkflowConstraints
                    const constraints = getDoi4WorkflowConstraints(
                      dates.workflowDates,
                      workflow.id
                    );
                    // wfMinStart is applied via minDateForStage + constraints.minStart
                    // We pass constraints.minEnd as wfMinEnd
                    wfMinEnd = constraints.minEnd || undefined;
                    // Override minStart for WF 4+ (from constraints)
                    // We handle this by passing a custom minStart per workflow below
                  }
                }

                // ── Effective minStart per workflow ──────────────────────
                let effectiveMinStart = minDateForStage;
                if (stage.stage === 4 && workflow.id >= 4) {
                  const constraints = getDoi4WorkflowConstraints(
                    dates.workflowDates,
                    workflow.id
                  );
                  effectiveMinStart = constraints.minStart || minDateForStage;
                }

                // ── DOI 5: no end date for monitoring ────────────────────
                const noEndDate = isMonitoring;

                return (
                  <WorkflowRow
                    key={workflow.id}
                    workflow={workflow}
                    index={index}
                    isFirst={index === 0}
                    isLast={index === workflows.length - 1}
                    checked={!!dates.checked?.[workflow.id]}
                    wfDates={wfDates}
                    wfMinStart={effectiveMinStart}
                    wfMinEnd={wfMinEnd}
                    noEndDate={noEndDate}
                    sharedStartDate={sharedStartDate}
                    sharedEndDate={sharedEndDate}
                    projectEnd={projectEnd}
                    stageUnlocked={stageUnlocked}
                    onStartChange={(val) => {
                      onUpdateWorkflowDate(workflow.id, "startDate", val);
                      // DOI 4 WF 1 changing start → sync WF 2 & 3
                      if (stage.stage === 4 && workflow.id === 1) {
                        onUpdateWorkflowDate(2, "startDate", val);
                        onUpdateWorkflowDate(3, "startDate", val);
                      }
                      // Clear end date if start moves past it
                      if (wfDates.endDate && val > wfDates.endDate) {
                        onUpdateWorkflowDate(workflow.id, "endDate", "");
                        if (stage.stage === 4 && workflow.id === 1) {
                          onUpdateWorkflowDate(2, "endDate", "");
                          onUpdateWorkflowDate(3, "endDate", "");
                        }
                      }
                    }}
                    onEndChange={(val) => {
                      onUpdateWorkflowDate(workflow.id, "endDate", val);
                      // DOI 4 WF 1 changing end → sync WF 2 & 3
                      if (stage.stage === 4 && workflow.id === 1) {
                        onUpdateWorkflowDate(2, "endDate", val);
                        onUpdateWorkflowDate(3, "endDate", val);
                      }
                    }}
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
