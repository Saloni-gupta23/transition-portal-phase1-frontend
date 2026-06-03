// hooks/useDoiStagesCache.ts
import { useState, useCallback } from "react";
import { doiService, type ApiDOIStage } from "@/services/doiService";

type RagValue = "green" | "amber" | "red" | null;
type Cache = Record<number, ApiDOIStage[]>;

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

function patchStage(
  cache: Cache,
  apiId: number,
  stageKey: string,
  patch: Partial<ApiDOIStage>
): Cache {
  return {
    ...cache,
    [apiId]: (cache[apiId] ?? []).map((s) =>
      s.stage_key !== stageKey ? s : { ...s, ...patch }
    ),
  };
}

export function useDoiStagesCache() {
  const [cache, setCache] = useState<Cache>({});
  const [doiRefresh, setDoiRefresh] = useState(0);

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

  // ── Workflow tick color ───────────────────────────────────────────────────
  const getWorkflowTickColor = useCallback(
    (projectId: string, stageKey: string, wpId: number): RagValue => {
      const stages = cache[Number(projectId)];
      if (!stages) return null;
      const stage = stages.find((s) => s.stage_key === stageKey);
      const wf = stage?.workflows.find((w) => w.workflow_seq === wpId);
      return (wf?.tick_color as RagValue) ?? null;
    },
    [cache]
  );

  // ── DOI badge color (per stage, independent) ─────────────────────────────
  const getDoiBadgeColor = useCallback(
    (projectId: string, stageKey: string): RagValue => {
      const stages = cache[Number(projectId)];
      if (!stages) return null;
      const stage = stages.find((s) => s.stage_key === stageKey);
      return (stage?.badge_color as RagValue) ?? null;
    },
    [cache]
  );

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

  // ── Set workflow tick color ───────────────────────────────────────────────
  const setWorkflowTickColor = useCallback(
    async (
      projectId: string,
      stageKey: string,
      wpId: number,
      color: RagValue
    ) => {
      const apiId = Number(projectId);
      setCache((prev) =>
        patchWorkflow(prev, apiId, stageKey, wpId, { tick_color: color })
      );
      setDoiRefresh((v) => v + 1);
      try {
        await doiService.setTickColor(apiId, stageKey, wpId, color);
      } catch {
        console.error("Failed to set tick color");
      }
    },
    []
  );

  // ── Set DOI badge color ───────────────────────────────────────────────────
  const setDoiBadgeColor = useCallback(
    async (projectId: string, stageKey: string, color: RagValue) => {
      const apiId = Number(projectId);
      setCache((prev) =>
        patchStage(prev, apiId, stageKey, { badge_color: color } as any)
      );
      setDoiRefresh((v) => v + 1);
      try {
        await doiService.setBadgeColor(apiId, stageKey, color);
      } catch {
        console.error("Failed to set badge color");
      }
    },
    []
  );

  return {
    doiStagesCache: cache,
    doiRefresh,
    loadStages,
    isWorkPackageChecked,
    getWorkflowDates,
    getWorkflowTickColor,
    getDoiBadgeColor,
    toggleWorkPackage,
    handleWorkflowDatesUpdated,
    setWorkflowTickColor,
    setDoiBadgeColor,
  };
}
