import { useState, useCallback } from "react";
import { doiService, type ApiDOIStage } from "@/services/doiService";

type RagValue = "green" | "amber" | "red" | null;

type Cache = Record<number, ApiDOIStage[]>;

// Stage key → milestone type mapping for Gantt sync
const STAGE_MILESTONE_MAP: Record<
  string,
  "milestone" | "golive" | "monitoring"
> = {
  "strategic-planning": "milestone",
  budget: "milestone",
  "operative-planning": "milestone",
  execution: "golive",
  monitoring: "monitoring",
};

function patchWorkflow(
  cache: Cache,
  apiId: number,
  stageKey: string,
  wpSeq: number,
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
              w.workflow_seq !== wpSeq ? w : { ...w, ...patch }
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

  // ─────────────────────────────────────────────────────────────────────────
  // setWorkflowTickColor
  //
  // Called when the user clicks a workflow tick circle on the dashboard table.
  // Saves tick_color to doi_workflows AND syncs rag_status on the same workflow
  // so the Gantt chart STATUS column circle updates automatically.
  //
  // tick color set  → rag_status = same color (green/amber/red)
  // tick color null → rag_status = null (Gantt shows empty/not-started circle)
  // ─────────────────────────────────────────────────────────────────────────
  const setWorkflowTickColor = useCallback(
    async (
      projectId: string,
      stageKey: string,
      wpId: number,
      color: RagValue
    ) => {
      const apiId = Number(projectId);

      // Optimistic update — tick color AND rag_status together
      setCache((prev) =>
        patchWorkflow(prev, apiId, stageKey, wpId, {
          tick_color: color,
          rag_status: color, // keep Gantt STATUS in sync
        })
      );
      setDoiRefresh((v) => v + 1);

      try {
        // Save tick_color (dashboard workflow circle)
        await doiService.setTickColor(apiId, stageKey, wpId, color);

        // Save rag_status (Gantt STATUS column circle) — same value
        await doiService.setRagStatus(apiId, stageKey, wpId, color);
      } catch (err) {
        console.error("Failed to set tick color / rag status sync:", err);
        // Revert on error
        try {
          const fresh = await doiService.getAllStages(apiId);
          setCache((prev) => ({ ...prev, [apiId]: fresh }));
        } catch {}
        setDoiRefresh((v) => v + 1);
      }
    },
    []
  );

  // ─────────────────────────────────────────────────────────────────────────
  // setDoiBadgeColor
  //
  // Called when the user clicks a DOI badge tick on the dashboard table.
  // Saves badge_color to doi_stages AND syncs milestone_type to doi_workflows
  // so the Gantt chart triangle appears automatically when the user navigates
  // to the project detail page.
  //
  // The milestone_type written is always workflow_seq = 1 (the first/only
  // workflow that carries the milestone marker for summary stages).
  //
  // color set   → milestone_type = per STAGE_MILESTONE_MAP (milestone/golive/monitoring)
  // color null  → milestone_type = null (clears the Gantt triangle)
  // ─────────────────────────────────────────────────────────────────────────
  const setDoiBadgeColor = useCallback(
    async (projectId: string, stageKey: string, color: RagValue) => {
      const apiId = Number(projectId);
      const milestoneType = color
        ? (STAGE_MILESTONE_MAP[stageKey] ?? "milestone")
        : null;

      // Optimistic local update
      setCache((prev) =>
        patchStage(prev, apiId, stageKey, { badge_color: color } as any)
      );
      setCache((prev) =>
        patchWorkflow(prev, apiId, stageKey, 1, {
          milestone_type: milestoneType,
        })
      );
      setDoiRefresh((v) => v + 1);

      try {
        // 1. Save badge color on doi_stages
        await doiService.setBadgeColor(apiId, stageKey, color);

        // 2. Save milestone_type on doi_workflows (workflow_seq = 1)
        //    This is what the Gantt chart reads to show the triangle marker.
        await doiService.setMilestone(apiId, stageKey, 1, milestoneType);
      } catch (err) {
        console.error("setDoiBadgeColor failed:", err);
        // Revert on error — reload from server
        try {
          const fresh = await doiService.getAllStages(apiId);
          setCache((prev) => ({ ...prev, [apiId]: fresh }));
        } catch {}
        setDoiRefresh((v) => v + 1);
      }
    },
    [] // no cache dependency — uses workflow_seq=1 directly, no cache lookup needed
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
