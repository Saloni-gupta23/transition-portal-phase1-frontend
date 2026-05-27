// components/create-transition/doi-planner/DOIPlanner.tsx

import { useEffect } from "react";
import { DOI_STAGES } from "@/data/doiData";
import { getStagePageData } from "@/data/doiStageData";
import { StageCard } from "./StageCard";
import { TimelineBar } from "./TimelineBar";
import type { DOIPlan, DOIStageDates } from "./types";
import { deriveStageEnd } from "./utils";

export type { DOIPlan, DOIStageDates };

interface DOIPlannerProps {
  plan: DOIPlan;
  onChange: (plan: DOIPlan) => void;
  projectStart?: string;
  projectEnd?: string;
}

export function DOIPlanner({
  plan,
  onChange,
  projectStart,
  projectEnd,
}: DOIPlannerProps) {
  // Auto-seed DOI-1 first workflow start from projectStart
  useEffect(() => {
    if (!projectStart) return;
    const stage1Key = "strategic-planning";
    const current = plan[stage1Key];
    const workflows = getStagePageData(stage1Key)?.workPackages ?? [];
    if (workflows.length === 0) return;

    const firstId = workflows[0].id;
    const existingStart = current?.workflowDates?.[firstId]?.startDate;
    if (!existingStart) {
      onChange({
        ...plan,
        [stage1Key]: {
          startDate: projectStart,
          endDate: current?.endDate ?? "",
          checked: current?.checked ?? {},
          workflowDates: {
            ...(current?.workflowDates ?? {}),
            [firstId]: {
              startDate: projectStart,
              endDate: current?.workflowDates?.[firstId]?.endDate ?? "",
            },
          },
        },
      });
    }
  }, [projectStart]);

  // ── Handlers (passed down to StageCard) ─────────────────────────────────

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
    val: string,
    workflowIds: number[]
  ) => {
    const current = plan[stageKey] ?? {
      startDate: "",
      endDate: "",
      checked: {},
      workflowDates: {},
    };
    const existingDates = current.workflowDates ?? {};
    const newWfDates = {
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
    };

    // Derive stage-level dates from first/last workflow
    const newStageStart = newWfDates[workflowIds[0]]?.startDate ?? "";
    const newStageEnd =
      newWfDates[workflowIds[workflowIds.length - 1]]?.endDate ?? "";

    onChange({
      ...plan,
      [stageKey]: {
        ...current,
        startDate: newStageStart,
        endDate: newStageEnd,
        workflowDates: newWfDates,
      },
    });
  };

  // ── Timeline bar data ────────────────────────────────────────────────────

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

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">
      <div className="space-y-4">
        {DOI_STAGES.map((stage, stageIndex) => {
          const dates: DOIStageDates = plan[stage.key] ?? {
            startDate: "",
            endDate: "",
            checked: {},
            workflowDates: {},
          };

          const workflows = getStagePageData(stage.key)?.workPackages ?? [];
          const workflowIds = workflows.map((w) => w.id);

          // Previous stage's end — used to constrain this stage's min start
          const prevStageKey =
            stageIndex > 0 ? DOI_STAGES[stageIndex - 1].key : null;
          const prevStageDates = prevStageKey ? plan[prevStageKey] : null;
          const prevStageWorkflows = prevStageKey
            ? (getStagePageData(prevStageKey)?.workPackages ?? [])
            : [];
          const prevStageWorkflowIds = prevStageWorkflows.map((w) => w.id);
          const prevStageEnd = prevStageDates
            ? deriveStageEnd(prevStageDates.workflowDates, prevStageWorkflowIds)
            : null;

          return (
            <StageCard
              key={stage.key}
              stage={stage}
              stageIndex={stageIndex}
              dates={dates}
              prevStageEnd={prevStageEnd}
              projectStart={projectStart}
              projectEnd={projectEnd}
              onToggleWorkflow={(workflowId) =>
                toggleWorkflow(stage.key, workflowId)
              }
              onUpdateWorkflowDate={(workflowId, field, val) =>
                updateWorkflowDate(
                  stage.key,
                  workflowId,
                  field,
                  val,
                  workflowIds
                )
              }
            />
          );
        })}
      </div>

      {spanMs && minMs && maxMs && (
        <TimelineBar plan={plan} minMs={minMs} spanMs={spanMs} maxMs={maxMs} />
      )}
    </div>
  );
}
