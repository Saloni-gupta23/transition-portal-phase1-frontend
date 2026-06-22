import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardHeader } from "@/components/ui-kit";
import { DOIGantt } from "@/components/doi-gantt/DOIGantt";
import { DOIStageModal } from "@/components/doi/DOIStageModal";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import type { RagStatus } from "@/components/doi-gantt/RagStatusCell";
import type { Project } from "@/data/mock";
import { useAuth, canEdit } from "@/lib/auth";

type RagValue = "green" | "amber" | "red" | null;

// When a milestone is set on the Gantt, reflect it as a green badge.
// When cleared, clear the badge too.
function milestoneToBadgeColor(
  type: "milestone" | "golive" | "monitoring" | null
): RagValue {
  return type ? "green" : null;
}

interface DOIPanelProps {
  project: Project;
  doiStages: ApiDOIStage[];
  onRefresh?: () => Promise<void> | void;
}

export function DOIPanel({ project, doiStages, onRefresh }: DOIPanelProps) {
  const { user } = useAuth();
  const editable = canEdit(user?.role);

  const [localStages, setLocalStages] = useState<ApiDOIStage[]>(doiStages);
  const [selectedStageKey, setSelectedStageKey] = useState<string | null>(null);

  useEffect(() => {
    setLocalStages(doiStages);
  }, [doiStages]);

  const selectedApiStage = useMemo(
    () => localStages.find((s) => s.stage_key === selectedStageKey),
    [localStages, selectedStageKey]
  );

  const syncRefresh = useCallback(async () => {
    await onRefresh?.();
  }, [onRefresh]);

  const openStage = useCallback((stageKey: string) => {
    setSelectedStageKey(stageKey);
  }, []);

  const closeStage = useCallback(() => {
    setSelectedStageKey(null);
  }, []);

  const handleToggleWorkflow = useCallback(
    async (workflowSeq: number, currentValue: boolean) => {
      if (!selectedStageKey || !editable) return;
      const newValue = !currentValue;
      setLocalStages((prev) =>
        prev.map((s) =>
          s.stage_key !== selectedStageKey
            ? s
            : {
                ...s,
                workflows: s.workflows.map((wf) =>
                  wf.workflow_seq !== workflowSeq
                    ? wf
                    : { ...wf, is_completed: newValue }
                ),
              }
        )
      );
      try {
        await doiService.toggleWorkflow(
          Number(project.apiId),
          selectedStageKey,
          workflowSeq,
          newValue
        );
        await syncRefresh();
      } catch (e) {
        console.error("Workflow toggle failed", e);
      }
    },
    [editable, project.apiId, selectedStageKey, syncRefresh]
  );

  const handleUpdateStageDates = useCallback(
    async (start: string, end: string) => {
      if (!selectedStageKey) return;
      setLocalStages((prev) =>
        prev.map((s) =>
          s.stage_key !== selectedStageKey
            ? s
            : { ...s, start_date: start || null, end_date: end || null }
        )
      );
      try {
        await doiService.updateStage(Number(project.apiId), selectedStageKey, {
          start_date: start || undefined,
          end_date: end || undefined,
        });
        await syncRefresh();
      } catch (e) {
        console.error("Stage date update failed", e);
      }
    },
    [project.apiId, selectedStageKey, syncRefresh]
  );

  const handleUpdateWorkflowDates = useCallback(
    async (workflowSeq: number, start: string, end: string) => {
      if (!selectedStageKey) return;
      setLocalStages((prev) =>
        prev.map((s) =>
          s.stage_key !== selectedStageKey
            ? s
            : {
                ...s,
                workflows: s.workflows.map((wf) =>
                  wf.workflow_seq !== workflowSeq
                    ? wf
                    : {
                        ...wf,
                        start_date: start || null,
                        end_date: end || null,
                      }
                ),
              }
        )
      );
      try {
        await doiService.updateWorkflowDates(
          Number(project.apiId),
          selectedStageKey,
          workflowSeq,
          start || null,
          end || null
        );
        await syncRefresh();
      } catch (e) {
        console.error("Workflow date update failed", e);
      }
    },
    [project.apiId, selectedStageKey, syncRefresh]
  );

  // ── Gantt milestone set → also sync badge_color on doi_stage ─────────────
  //
  // When the user sets a milestone triangle on the Gantt chart,
  // we write milestone_type to doi_workflows AND badge_color to doi_stages.
  // This keeps the dashboard DOI tick in sync with the Gantt automatically.
  //
  // milestone type set  → badge_color = "green"
  // milestone cleared   → badge_color = null
  const handleSetMilestone = useCallback(
    async (
      stageKey: string,
      workflowSeq: number,
      type: "milestone" | "golive" | "monitoring" | null
    ) => {
      if (!editable) return;

      const badgeColor = milestoneToBadgeColor(type);

      // Optimistic update
      setLocalStages((prev) =>
        prev.map((s) =>
          s.stage_key !== stageKey
            ? s
            : {
                ...s,
                badge_color: badgeColor,
                workflows: s.workflows.map((wf) =>
                  wf.workflow_seq !== workflowSeq
                    ? wf
                    : { ...wf, milestone_type: type }
                ),
              }
        )
      );

      try {
        // Save milestone_type on workflow (Gantt triangle)
        await doiService.setMilestone(
          Number(project.apiId),
          stageKey,
          workflowSeq,
          type
        );

        // Save badge_color on stage (dashboard DOI tick)
        await doiService.setBadgeColor(
          Number(project.apiId),
          stageKey,
          badgeColor
        );

        await syncRefresh();
      } catch (e) {
        console.error("Milestone set failed", e);
        await syncRefresh();
      }
    },
    [editable, project.apiId, syncRefresh]
  );

  // ── Gantt STATUS circle set → also sync tick_color on dashboard ──────────
  //
  // When the user clicks the STATUS circle on the Gantt chart and sets a RAG,
  // we write rag_status to doi_workflows AND tick_color to the same workflow
  // so the dashboard workflow tick circle updates automatically.
  //
  // rag_status set  → tick_color = same color
  // rag_status null → tick_color = null
  const handleSetRagStatus = useCallback(
    async (stageKey: string, workflowSeq: number, status: RagStatus) => {
      if (!editable) return;

      // Optimistic update — both rag_status and tick_color
      setLocalStages((prev) =>
        prev.map((s) =>
          s.stage_key !== stageKey
            ? s
            : {
                ...s,
                workflows: s.workflows.map((wf) =>
                  wf.workflow_seq !== workflowSeq
                    ? wf
                    : { ...wf, rag_status: status, tick_color: status }
                ),
              }
        )
      );

      try {
        // Save rag_status (Gantt STATUS column)
        await doiService.setRagStatus(
          Number(project.apiId),
          stageKey,
          workflowSeq,
          status
        );

        // Save tick_color (dashboard workflow circle) — same value
        await doiService.setTickColor(
          Number(project.apiId),
          stageKey,
          workflowSeq,
          status
        );

        await syncRefresh();
      } catch (e) {
        console.error("RAG status set failed", e);
        await syncRefresh();
      }
    },
    [editable, project.apiId, syncRefresh]
  );

  return (
    <>
      <Card>
        <CardHeader title="Gantt chart" />
        <div className="p-5">
          <DOIGantt
            project={project}
            doiStages={localStages}
            onStageClick={openStage}
            onSetMilestone={handleSetMilestone}
            onSetRagStatus={handleSetRagStatus}
            editable={editable}
          />
        </div>
      </Card>

      <DOIStageModal
        open={!!selectedStageKey}
        project={project}
        stageKey={selectedStageKey}
        apiStage={selectedApiStage}
        editable={editable}
        onClose={closeStage}
        onToggle={handleToggleWorkflow}
        onUpdateStageDates={handleUpdateStageDates}
        onUpdateWorkflowDates={handleUpdateWorkflowDates}
      />
    </>
  );
}
