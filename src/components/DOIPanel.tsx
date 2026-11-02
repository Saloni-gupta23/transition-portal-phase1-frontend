import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardHeader } from "@/components/ui-kit";
import { DOIGantt } from "@/components/doi-gantt/DOIGantt";
import { DOIStageModal } from "@/components/doi/DOIStageModal";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import type { RagStatus } from "@/components/doi-gantt/RagStatusCell";
import type { Project } from "@/data/mock";
import { useAuth, canUpdateTransition } from "@/lib/auth";
import {
  completionForColor,
  deriveBadgeFromRagStatus,
  type RagValue,
} from "@/lib/doiStatusRollup";

import { deriveBadgeFromTickColors } from "@/lib/doiStatusRollup";

/**
 * Badge colour to apply when a Gantt milestone is set or cleared.
 *
 * This used to return a flat "green" for any milestone type, which overrode
 * the rollup — a stage with red workflows still showed a green DOI badge, and
 * the same component's handleSetRagStatus used the rollup, so the two paths
 * disagreed. Clearing the milestone still clears the badge; setting one derives
 * the badge from the stage's actual tick colours, falling back to green only
 * when nothing has been coloured yet.
 */
function milestoneToBadgeColor(
  type: "milestone" | "golive" | "monitoring" | null,
  stage: ApiDOIStage | undefined,
): RagValue {
  if (!type) return null;
  if (!stage) return "green";
  const derived = deriveBadgeFromTickColors(
    stage.workflows,
    stage.workflows.map((w) => w.workflow_seq),
  );
  return derived ?? "green";
}

interface DOIPanelProps {
  project: Project;
  doiStages: ApiDOIStage[];
  onRefresh?: () => Promise<void> | void;
}

export function DOIPanel({ project, doiStages, onRefresh }: DOIPanelProps) {
  const { user } = useAuth();
  const editable = canUpdateTransition(user?.role);

  const [localStages, setLocalStages] = useState<ApiDOIStage[]>(doiStages);
  const [selectedStageKey, setSelectedStageKey] = useState<string | null>(null);

  useEffect(() => {
    setLocalStages(doiStages);
  }, [doiStages]);

  const selectedApiStage = useMemo(
    () => localStages.find((s) => s.stage_key === selectedStageKey),
    [localStages, selectedStageKey],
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
                    : { ...wf, is_completed: newValue },
                ),
              },
        ),
      );
      // Rethrown, not swallowed: the matrix awaits this inside its save and
      // must not report success when the write failed. It refreshes once via
      // onPersisted when the whole batch lands, so no reload here.
      try {
        await doiService.toggleWorkflow(
          Number(project.apiId),
          selectedStageKey,
          workflowSeq,
          newValue,
        );
      } catch (e) {
        setLocalStages((prev) =>
          prev.map((s) =>
            s.stage_key !== selectedStageKey
              ? s
              : {
                  ...s,
                  workflows: s.workflows.map((wf) =>
                    wf.workflow_seq !== workflowSeq
                      ? wf
                      : { ...wf, is_completed: currentValue },
                  ),
                },
          ),
        );
        throw e;
      }
    },
    [editable, project.apiId, selectedStageKey],
  );

  const handleUpdateStageDates = useCallback(
    async (start: string, end: string) => {
      if (!selectedStageKey) return;
      setLocalStages((prev) =>
        prev.map((s) =>
          s.stage_key !== selectedStageKey
            ? s
            : { ...s, start_date: start || null, end_date: end || null },
        ),
      );
      // `null`, not `undefined` — an omitted key leaves the column alone, so a
      // cleared stage date used to keep its old value.
      await doiService.updateStage(Number(project.apiId), selectedStageKey, {
        start_date: start || null,
        end_date: end || null,
      });
    },
    [project.apiId, selectedStageKey],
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
                      },
                ),
              },
        ),
      );
      await doiService.updateWorkflowDates(
        Number(project.apiId),
        selectedStageKey,
        workflowSeq,
        start || null,
        end || null,
      );
    },
    [project.apiId, selectedStageKey],
  );

  /** Submits the stage and advances the transition's current DOI. */
  const handleSubmitStage = useCallback(async () => {
    if (!selectedStageKey) return;
    await doiService.submitStage(Number(project.apiId), selectedStageKey);
  }, [project.apiId, selectedStageKey]);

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
      type: "milestone" | "golive" | "monitoring" | null,
    ) => {
      if (!editable) return;

      const stage = localStages.find((s) => s.stage_key === stageKey);
      const badgeColor = milestoneToBadgeColor(type, stage);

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
                    : { ...wf, milestone_type: type },
                ),
              },
        ),
      );

      try {
        // Save milestone_type on workflow (Gantt triangle)
        await doiService.setMilestone(
          Number(project.apiId),
          stageKey,
          workflowSeq,
          type,
        );

        // Save badge_color on stage (dashboard DOI tick)
        await doiService.setBadgeColor(
          Number(project.apiId),
          stageKey,
          badgeColor,
        );

        await syncRefresh();
      } catch (e) {
        console.error("Milestone set failed", e);
        await syncRefresh();
      }
    },
    [editable, localStages, project.apiId, syncRefresh],
  );

  // ── Gantt STATUS circle set → sync back to the dashboard ─────────────────
  //
  // When the user clicks a STATUS circle on the Gantt chart we write, for every
  // workflow behind that row:
  //   1. rag_status   (the Gantt STATUS column itself)
  //   2. tick_color   (the dashboard workflow tick circle)
  //   3. is_completed (the DOI page checkbox) — green ticks, blank unticks,
  //      amber/red leave it alone
  // and then badge_color on the stage (the DOI-1 … DOI-5 circle on the
  // dashboard), rolled up from the STATUS of every row in the stage: any red →
  // red, any amber → amber, all green → green, all cleared → cleared. This is
  // the mirror of the dashboard → Gantt direction.
  //
  // A row can cover several workflows (DOI-1/2/3 are one row for the whole
  // stage, DOI-4 groups 4+5 and 6+7). This used to write only the row's first
  // workflow while reading the colour from all of them, so clearing a row whose
  // colour came from a later workflow looked like it did nothing.
  const handleSetRagStatus = useCallback(
    async (stageKey: string, workflowSeqs: number[], status: RagStatus) => {
      if (!editable || workflowSeqs.length === 0) return;

      const complete = completionForColor(status);

      const applyRag = (wf: ApiDOIStage["workflows"][number]) =>
        !workflowSeqs.includes(wf.workflow_seq)
          ? wf
          : {
              ...wf,
              rag_status: status,
              tick_color: status,
              ...(complete === null ? {} : { is_completed: complete }),
            };

      // Roll the stage's Gantt rows up into the DOI status
      const stage = localStages.find((s) => s.stage_key === stageKey);
      const newBadgeColor = deriveBadgeFromRagStatus(
        (stage?.workflows ?? []).map(applyRag),
      );
      const badgeChanged =
        newBadgeColor !== ((stage?.badge_color as RagValue) ?? null);

      // Optimistic update — rag_status, tick_color and the DOI badge
      setLocalStages((prev) =>
        prev.map((s) =>
          s.stage_key !== stageKey
            ? s
            : {
                ...s,
                ...(badgeChanged ? { badge_color: newBadgeColor } : {}),
                workflows: s.workflows.map(applyRag),
              },
        ),
      );

      try {
        // Every workflow in the row: rag_status (Gantt STATUS column) and
        // tick_color (dashboard workflow circle). Independent of each other.
        await Promise.all(
          workflowSeqs.flatMap((seq) => [
            doiService.setRagStatus(
              Number(project.apiId),
              stageKey,
              seq,
              status,
            ),
            doiService.setTickColor(
              Number(project.apiId),
              stageKey,
              seq,
              status,
            ),
          ]),
        );

        // The DOI page checkbox. Serialised: each toggle recalculates the
        // stage's completion server-side, and concurrent recalcs can land out
        // of order and store a stale percentage.
        if (complete !== null) {
          for (const seq of workflowSeqs) {
            await doiService.toggleWorkflow(
              Number(project.apiId),
              stageKey,
              seq,
              complete,
            );
          }
        }

        // Save the rolled-up DOI status (dashboard DOI-1 … DOI-5 circle).
        // No rag cascade here — it would overwrite the very rows we derived
        // this colour from.
        if (badgeChanged) {
          await doiService.setBadgeColor(
            Number(project.apiId),
            stageKey,
            newBadgeColor,
            false,
          );
        }

        await syncRefresh();
      } catch (e) {
        console.error("RAG status set failed", e);
        await syncRefresh();
      }
    },
    [editable, localStages, project.apiId, syncRefresh],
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
        stageKey={selectedStageKey}
        apiStage={selectedApiStage}
        editable={editable}
        onClose={closeStage}
        onToggle={handleToggleWorkflow}
        onUpdateStageDates={handleUpdateStageDates}
        onUpdateWorkflowDates={handleUpdateWorkflowDates}
        onSubmitStage={handleSubmitStage}
        onPersisted={syncRefresh}
      />
    </>
  );
}
