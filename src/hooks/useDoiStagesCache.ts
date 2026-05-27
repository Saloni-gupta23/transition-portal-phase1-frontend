// hooks/useDoiStagesCache.ts
//
// Manages the per-transition DOI stages cache used by the dashboard table.
// Exposes helpers for toggling workflow completion and updating workflow dates,
// both with optimistic updates and rollback on failure.

import { useState, useCallback } from "react";
import { doiService, type ApiDOIStage } from "@/services/doiService";

type Cache = Record<number, ApiDOIStage[]>;

/** Immutably update a single workflow inside the cache */
function patchWorkflow(
  cache: Cache,
  apiId: number,
  stageKey: string,
  wpId: number,
  patch: Partial<ApiDOIStage["workflows"][number]>
): Cache {
  return {
    ...cache,
    [apiId]: (cache[apiId] ?? []).map((s) =>
      s.stage_key !== stageKey
        ? s
        : {
            ...s,
            workflows: s.workflows.map((w) =>
              w.workflow_seq !== wpId ? w : { ...w, ...patch }
            ),
          }
    ),
  };
}

export function useDoiStagesCache() {
  const [cache, setCache] = useState<Cache>({});
  const [doiRefresh, setDoiRefresh] = useState(0);

  // ── Load stages for one transition (skips if already cached) ────────────
  const loadStages = useCallback(
    async (transitionId: number) => {
      if (cache[transitionId]) return;
      try {
        const stages = await doiService.getAllStages(transitionId);
        setCache((prev) => ({ ...prev, [transitionId]: stages }));
      } catch (e) {
        console.error(e);
      }
    },
    [cache]
  );

  // ── Read helpers ─────────────────────────────────────────────────────────
  const isWorkPackageChecked = useCallback(
    (projectId: string, stageKey: string, wpId: number): boolean => {
      const stages = cache[Number(projectId)];
      if (!stages) return false;
      const stage = stages.find((s) => s.stage_key === stageKey);
      return (
        stage?.workflows.find((w) => w.workflow_seq === wpId)?.is_completed ??
        false
      );
    },
    [cache]
  );

  const getWorkflowDates = useCallback(
    (projectId: string, stageKey: string, wpId: number) => {
      const stages = cache[Number(projectId)];
      if (!stages) return { startDate: "", endDate: "" };
      const stage = stages.find((s) => s.stage_key === stageKey);
      const wf = stage?.workflows.find((w) => w.workflow_seq === wpId);
      return {
        startDate: wf?.start_date ? wf.start_date.split("T")[0] : "",
        endDate: wf?.end_date ? wf.end_date.split("T")[0] : "",
      };
    },
    [cache]
  );

  // ── Write helpers ────────────────────────────────────────────────────────

  /** Optimistic toggle with rollback */
  const toggleWorkPackage = useCallback(
    async (projectId: string, stageKey: string, wpId: number) => {
      const apiId = Number(projectId);
      const stages = cache[apiId];
      const stage = stages?.find((s) => s.stage_key === stageKey);
      const wf = stage?.workflows.find((w) => w.workflow_seq === wpId);
      const currentlyChecked = wf?.is_completed ?? false;

      setCache((prev) =>
        patchWorkflow(prev, apiId, stageKey, wpId, {
          is_completed: !currentlyChecked,
        })
      );
      setDoiRefresh((v) => v + 1);

      try {
        await doiService.toggleWorkflow(
          apiId,
          stageKey,
          wpId,
          !currentlyChecked
        );
      } catch {
        // Rollback
        setCache((prev) =>
          patchWorkflow(prev, apiId, stageKey, wpId, {
            is_completed: currentlyChecked,
          })
        );
        setDoiRefresh((v) => v + 1);
      }
    },
    [cache]
  );

  /** Local-only update (called after successful API save in WorkflowDateCell) */
  const handleWorkflowDatesUpdated = useCallback(
    (
      projectId: string,
      stageKey: string,
      wpId: number,
      start: string,
      end: string
    ) => {
      const apiId = Number(projectId);
      setCache((prev) =>
        patchWorkflow(prev, apiId, stageKey, wpId, {
          start_date: start || null,
          end_date: end || null,
        })
      );
    },
    []
  );

  return {
    doiStagesCache: cache,
    doiRefresh,
    loadStages,
    isWorkPackageChecked,
    getWorkflowDates,
    toggleWorkPackage,
    handleWorkflowDatesUpdated,
  };
}
