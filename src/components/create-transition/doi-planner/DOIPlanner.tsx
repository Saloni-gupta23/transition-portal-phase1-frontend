// components/create-transition/doi-planner/DOIPlanner.tsx
import { useEffect } from "react";
import { DOI_STAGES } from "@/data/doiData";
import { getStagePageData } from "@/data/doiStageData";
import { StageCard } from "./StageCard";
import { TimelineBar } from "./TimelineBar";
import type { DOIPlan, DOIStageDates } from "./types";
import { deriveStageEnd, isStageMilestoneComplete } from "./utils";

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
  // ── Auto-seed DOI-1 first workflow start from projectStart ───────────────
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

  // ── Compute derived values needed for stage locking ──────────────────────
  const doi1Key = "strategic-planning";
  const doi2Key = "budget";
  const doi3Key = "operative-planning";
  const doi4Key = "execution";

  const doi1Workflows = getStagePageData(doi1Key)?.workPackages ?? [];
  const doi2Workflows = getStagePageData(doi2Key)?.workPackages ?? [];
  const doi3Workflows = getStagePageData(doi3Key)?.workPackages ?? [];
  const doi4Workflows = getStagePageData(doi4Key)?.workPackages ?? [];

  const doi1Data = plan[doi1Key];
  const doi2Data = plan[doi2Key];
  const doi3Data = plan[doi3Key];
  const doi4Data = plan[doi4Key];

  // DOI 1: milestone-complete = single workflow has start + end + checked
  const doi1MilestoneComplete = isStageMilestoneComplete(
    doi1Data?.checked,
    doi1Data?.workflowDates,
    doi1Workflows.map((w) => w.id)
  );

  // DOI 2: milestone-complete = ALL 6 workflows have start + end + checked
  const doi2MilestoneComplete = isStageMilestoneComplete(
    doi2Data?.checked,
    doi2Data?.workflowDates,
    doi2Workflows.map((w) => w.id)
  );

  // Derived end dates for sequential dependency
  const doi1End =
    deriveStageEnd(
      doi1Data?.workflowDates,
      doi1Workflows.map((w) => w.id)
    ) || null;

  const doi2End =
    deriveStageEnd(
      doi2Data?.workflowDates,
      doi2Workflows.map((w) => w.id)
    ) || null;

  const doi3End =
    deriveStageEnd(
      doi3Data?.workflowDates,
      doi3Workflows.map((w) => w.id)
    ) || null;

  const doi4End =
    deriveStageEnd(
      doi4Data?.workflowDates,
      doi4Workflows.map((w) => w.id)
    ) || null;

  // ── Handlers ──────────────────────────────────────────────────────────────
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
      workflowIds
        .map((id) => newWfDates[id]?.endDate)
        .filter(Boolean)
        .reduce((max: string, d: string) => (d > max ? d : max), "") ?? "";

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

  // ── Timeline bar data ─────────────────────────────────────────────────────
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

  // ── Render ────────────────────────────────────────────────────────────────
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

          // Determine prevStageEnd for sequential stages (DOI 3→4→5)
          let prevStageEnd: string | null = null;
          if (stage.stage === 3) {
            // DOI 3 unlocks after BOTH DOI 1 and DOI 2 are milestone-complete
            // prevStageEnd = later of doi1End and doi2End
            const candidates = [doi1End, doi2End].filter(Boolean) as string[];
            prevStageEnd =
              candidates.length > 0
                ? candidates.reduce((latest, d) => (d > latest ? d : latest))
                : null;
          } else if (stage.stage === 4) {
            prevStageEnd = doi3End;
          } else if (stage.stage === 5) {
            prevStageEnd = doi4End;
          }

          return (
            <StageCard
              key={stage.key}
              stage={stage}
              stageIndex={stageIndex}
              dates={dates}
              doi1End={doi1End}
              doi2End={doi2End}
              doi1MilestoneComplete={doi1MilestoneComplete}
              doi2MilestoneComplete={doi2MilestoneComplete}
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
