import { useState, useCallback, useRef } from "react";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import {
  completionForColor,
  deriveBadgeFromTickColors,
  deriveDoiInProgress,
  deriveStageBadge,
  type RagValue,
} from "@/lib/doiStatusRollup";

type Workflow = ApiDOIStage["workflows"][number];

type Cache = Record<number, ApiDOIStage[]>;

// The DOI badge and Gantt milestones are derived by the server after every
// workflow write (backend utils/doiStatus.js). The writers below patch the
// badge optimistically with the same rule and then refetch the stage, rather
// than writing badge / milestone themselves — that used to mark DOI-4 "Go Live"
// on its first workflow and turn the badge green on the first green workflow.

// ─── DOI-4 Gantt row groupings (workflow_seq → Gantt row index) ───────────────
// Mirrors EXECUTION_GANTT_ROWS in components/doi-gantt/constants.ts.
const EXECUTION_GROUPS: number[][] = [[1], [2], [3], [4, 5], [6, 7]];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function patchWorkflowMany(
  cache: Cache,
  apiId: number,
  stageKey: string,
  patches: Array<{ seq: number; patch: Partial<Workflow> }>,
): Cache {
  return {
    ...cache,
    [apiId]: (cache[apiId] ?? []).map((s) =>
      s.stage_key !== stageKey
        ? s
        : {
            ...s,
            workflows: s.workflows.map((w) => {
              const found = patches.find((p) => p.seq === w.workflow_seq);
              return found ? { ...w, ...found.patch } : w;
            }),
          },
    ),
  };
}

function patchWorkflow(
  cache: Cache,
  apiId: number,
  stageKey: string,
  wpSeq: number,
  patch: Partial<Workflow>,
): Cache {
  return patchWorkflowMany(cache, apiId, stageKey, [{ seq: wpSeq, patch }]);
}

function patchAllWorkflows(
  cache: Cache,
  apiId: number,
  stageKey: string,
  patch: Partial<Workflow>,
): Cache {
  return {
    ...cache,
    [apiId]: (cache[apiId] ?? []).map((s) =>
      s.stage_key !== stageKey
        ? s
        : { ...s, workflows: s.workflows.map((w) => ({ ...w, ...patch })) },
    ),
  };
}

function patchStage(
  cache: Cache,
  apiId: number,
  stageKey: string,
  patch: Partial<ApiDOIStage>,
): Cache {
  return {
    ...cache,
    [apiId]: (cache[apiId] ?? []).map((s) =>
      s.stage_key !== stageKey ? s : { ...s, ...patch },
    ),
  };
}

const deriveGroupRagStatus = deriveBadgeFromTickColors;

/** Stage workflows after `patches`, for deriving the optimistic badge. */
function applyPatches(
  workflows: Workflow[],
  patches: Array<{ seq: number; patch: Partial<Workflow> }>,
): Workflow[] {
  return workflows.map((w) => {
    const found = patches.filter((p) => p.seq === w.workflow_seq);
    return found.reduce((acc, p) => ({ ...acc, ...p.patch }), w);
  });
}

// ─────────────────────────────────────────────────────────────────────────────

export function useDoiStagesCache() {
  const [cache, setCache] = useState<Cache>({});
  const [doiRefresh, setDoiRefresh] = useState(0);

  // A ref mirror of `cache` so the callbacks below don't have to list it as a
  // dependency. Previously every callback (including loadStages) was rebuilt on
  // each cache mutation, which re-fired the dashboard's load effect and remounted
  // every table row.
  const cacheRef = useRef<Cache>({});
  const inFlight = useRef<Set<number>>(new Set());

  const applyCache = useCallback((next: Cache) => {
    cacheRef.current = next;
    setCache(next);
  }, []);

  const mutate = useCallback((fn: (prev: Cache) => Cache) => {
    const next = fn(cacheRef.current);
    cacheRef.current = next;
    setCache(next);
  }, []);

  /**
   * Loads any transitions not already cached or in flight.
   * The old per-id loadStages depended on `cache`, so N transitions produced N
   * concurrent fetches that all saw an empty cache, then re-ran as each result
   * landed.
   */
  const loadStagesFor = useCallback(
    async (transitionIds: number[]) => {
      const todo = transitionIds.filter(
        (id) => !cacheRef.current[id] && !inFlight.current.has(id),
      );
      if (!todo.length) return;
      todo.forEach((id) => inFlight.current.add(id));

      const results = await Promise.all(
        todo.map(async (id) => {
          try {
            return [id, await doiService.getAllStages(id)] as const;
          } catch (e) {
            console.error(`Failed to load DOI stages for ${id}`, e);
            return [id, null] as const;
          } finally {
            inFlight.current.delete(id);
          }
        }),
      );

      const next = { ...cacheRef.current };
      let changed = false;
      for (const [id, stages] of results) {
        if (stages) {
          next[id] = stages;
          changed = true;
        }
      }
      if (changed) applyCache(next);
    },
    [applyCache],
  );

  /**
   * Adds stages that arrived with the transitions list. Cached entries win:
   * they may hold an edit made after the list was requested.
   */
  const primeStages = useCallback(
    (stagesById: Cache) => {
      const missing = Object.entries(stagesById).filter(
        ([id]) => !cacheRef.current[Number(id)],
      );
      if (!missing.length) return;
      applyCache({ ...cacheRef.current, ...Object.fromEntries(missing) });
    },
    [applyCache],
  );

  /** Single-id convenience wrapper. */
  const loadStages = useCallback(
    (transitionId: number) => loadStagesFor([transitionId]),
    [loadStagesFor],
  );

  const refetch = useCallback(
    async (apiId: number) => {
      try {
        const fresh = await doiService.getAllStages(apiId);
        mutate((prev) => ({ ...prev, [apiId]: fresh }));
      } catch (e) {
        console.error("Failed to refresh DOI stages", e);
      }
      setDoiRefresh((v) => v + 1);
    },
    [mutate],
  );

  // ── Readers (stable identities, read through the ref) ────────────────────

  const isWorkPackageChecked = useCallback(
    (projectId: string, stageKey: string, wpId: number): boolean => {
      const stage = cacheRef.current[Number(projectId)]?.find(
        (s) => s.stage_key === stageKey,
      );
      return (
        stage?.workflows.find((w) => w.workflow_seq === wpId)?.is_completed ??
        false
      );
    },
    // `cache` is listed so consumers re-render when data changes, even though
    // the read itself goes through the ref.
    [cache], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const getWorkflowDates = useCallback(
    (projectId: string, stageKey: string, wpId: number) => {
      const stage = cacheRef.current[Number(projectId)]?.find(
        (s) => s.stage_key === stageKey,
      );
      const wf = stage?.workflows.find((w) => w.workflow_seq === wpId);
      return {
        startDate: wf?.start_date ? wf.start_date.split("T")[0] : "",
        endDate: wf?.end_date ? wf.end_date.split("T")[0] : "",
      };
    },
    [cache], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const getWorkflowTickColor = useCallback(
    (projectId: string, stageKey: string, wpId: number): RagValue => {
      const stage = cacheRef.current[Number(projectId)]?.find(
        (s) => s.stage_key === stageKey,
      );
      return (
        (stage?.workflows.find((w) => w.workflow_seq === wpId)
          ?.tick_color as RagValue) ?? null
      );
    },
    [cache], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const getDoiBadgeColor = useCallback(
    (projectId: string, stageKey: string): RagValue => {
      const stage = cacheRef.current[Number(projectId)]?.find(
        (s) => s.stage_key === stageKey,
      );
      return (stage?.badge_color as RagValue) ?? null;
    },
    [cache], // eslint-disable-line react-hooks/exhaustive-deps
  );

  /** `fallback` (the stored current_doi) covers rows still loading their stages. */
  const getDoiInProgress = useCallback(
    (projectId: string, fallback: number): number => {
      const stages = cacheRef.current[Number(projectId)];
      return stages?.length ? deriveDoiInProgress(stages) : fallback;
    },
    [cache], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // ── Writers ──────────────────────────────────────────────────────────────

  const toggleWorkPackage = useCallback(
    async (projectId: string, stageKey: string, wpId: number) => {
      const apiId = Number(projectId);
      const stage = cacheRef.current[apiId]?.find(
        (s) => s.stage_key === stageKey,
      );
      const wf = stage?.workflows.find((w) => w.workflow_seq === wpId);
      const currentlyChecked = wf?.is_completed ?? false;
      const patch = { is_completed: !currentlyChecked };

      mutate((prev) => {
        const next = patchWorkflow(prev, apiId, stageKey, wpId, patch);
        return stage
          ? patchStage(next, apiId, stageKey, {
              badge_color: deriveStageBadge(
                applyPatches(stage.workflows, [{ seq: wpId, patch }]),
              ),
            })
          : next;
      });
      setDoiRefresh((v) => v + 1);

      try {
        await doiService.toggleWorkflow(
          apiId,
          stageKey,
          wpId,
          !currentlyChecked,
        );
        // Picks up the server-derived badge and Gantt milestones.
        await refetch(apiId);
      } catch (e) {
        console.error("Failed to toggle workflow", e);
        mutate((prev) =>
          patchWorkflow(prev, apiId, stageKey, wpId, {
            is_completed: currentlyChecked,
          }),
        );
        setDoiRefresh((v) => v + 1);
      }
    },
    [mutate, refetch],
  );

  const handleWorkflowDatesUpdated = useCallback(
    (
      projectId: string,
      stageKey: string,
      wpId: number,
      start: string,
      end: string,
    ) => {
      mutate((prev) =>
        patchWorkflow(prev, Number(projectId), stageKey, wpId, {
          start_date: start || null,
          end_date: end || null,
        }),
      );
    },
    [mutate],
  );

  /**
   * Sets tick_color on a workflow and cascades:
   *   1. rag_status on the same workflow (Gantt STATUS column)
   *   2. is_completed on the same workflow — green ticks it, blank unticks it,
   *      amber/red leave it as it was (see completionForColor)
   *   3. for DOI-4, rag_status across the shared Gantt row group
   * The stage badge and Gantt milestones are then derived by the server; the
   * badge is patched optimistically and everything is refetched.
   */
  const setWorkflowTickColor = useCallback(
    async (
      projectId: string,
      stageKey: string,
      wpId: number,
      color: RagValue,
    ) => {
      const apiId = Number(projectId);
      const stage = cacheRef.current[apiId]?.find(
        (s) => s.stage_key === stageKey,
      );
      if (!stage) return;

      const previous = cacheRef.current[apiId];
      const complete = completionForColor(color);

      const updatedWorkflows = stage.workflows.map((w) =>
        w.workflow_seq === wpId
          ? {
              ...w,
              tick_color: color,
              rag_status: color,
              ...(complete === null ? {} : { is_completed: complete }),
            }
          : w,
      );

      let groupSyncs: Array<{ seq: number; ragStatus: RagValue }> = [];
      if (stageKey === "execution") {
        const group = EXECUTION_GROUPS.find((g) => g.includes(wpId));
        if (group && group.length > 1) {
          const groupRag = deriveGroupRagStatus(updatedWorkflows, group);
          groupSyncs = group
            .filter((seq) => seq !== wpId)
            .map((seq) => ({ seq, ragStatus: groupRag }));
        }
      }

      // setRagStatus writes tick_color too (DOIWorkflow.setStatus), so the
      // group peers' tick colours move with their rag_status.
      const allPatches: Array<{ seq: number; patch: Partial<Workflow> }> = [
        {
          seq: wpId,
          patch: {
            tick_color: color,
            rag_status: color,
            ...(complete === null ? {} : { is_completed: complete }),
          },
        },
        ...groupSyncs.map(({ seq, ragStatus }) => ({
          seq,
          patch: {
            rag_status: ragStatus,
            tick_color: ragStatus,
          } as Partial<Workflow>,
        })),
      ];
      const newBadgeColor = deriveStageBadge(
        applyPatches(stage.workflows, allPatches),
      );

      mutate((prev) =>
        patchStage(
          patchWorkflowMany(prev, apiId, stageKey, allPatches),
          apiId,
          stageKey,
          { badge_color: newBadgeColor },
        ),
      );
      setDoiRefresh((v) => v + 1);

      try {
        await doiService.setTickColor(apiId, stageKey, wpId, color);
        await doiService.setRagStatus(apiId, stageKey, wpId, color);
        if (complete !== null) {
          await doiService.toggleWorkflow(apiId, stageKey, wpId, complete);
        }

        // Independent of each other — no need to serialise.
        await Promise.all(
          groupSyncs.map(({ seq, ragStatus }) =>
            doiService.setRagStatus(apiId, stageKey, seq, ragStatus),
          ),
        );

        // Server-derived badge and Gantt milestones.
        await refetch(apiId);
      } catch (err) {
        console.error("setWorkflowTickColor failed:", err);
        // Roll back locally first so the UI is never left showing a value the
        // server rejected, then reconcile from the server.
        if (previous) mutate((prev) => ({ ...prev, [apiId]: previous }));
        setDoiRefresh((v) => v + 1);
        await refetch(apiId);
      }
    },
    [mutate, refetch],
  );

  /**
   * The DOI-1 … DOI-5 badge on the dashboard. Setting it applies the colour to
   * every workflow in the stage (rag_status + tick_color; green ticks them all,
   * blank unticks them), and the server re-derives the badge and Gantt
   * milestones from that.
   */
  const setDoiBadgeColor = useCallback(
    async (projectId: string, stageKey: string, color: RagValue) => {
      const apiId = Number(projectId);
      const previous = cacheRef.current[apiId];
      const complete = completionForColor(color);

      mutate((prev) => {
        const next = patchStage(prev, apiId, stageKey, { badge_color: color });
        // tick_color as well as rag_status: the API cascades both, and patching
        // only rag_status here left the dashboard's own tick circles showing
        // their old colour until the next refetch.
        return patchAllWorkflows(next, apiId, stageKey, {
          rag_status: color,
          tick_color: color,
          ...(complete === null ? {} : { is_completed: complete }),
        });
      });
      setDoiRefresh((v) => v + 1);

      try {
        await doiService.setBadgeColor(apiId, stageKey, color, true);
        await refetch(apiId);
      } catch (err) {
        console.error("setDoiBadgeColor failed:", err);
        if (previous) mutate((prev) => ({ ...prev, [apiId]: previous }));
        setDoiRefresh((v) => v + 1);
        await refetch(apiId);
      }
    },
    [mutate, refetch],
  );

  return {
    doiStagesCache: cache,
    doiRefresh,
    loadStages,
    loadStagesFor,
    primeStages,
    refetch,
    isWorkPackageChecked,
    getWorkflowDates,
    getWorkflowTickColor,
    getDoiBadgeColor,
    getDoiInProgress,
    toggleWorkPackage,
    handleWorkflowDatesUpdated,
    setWorkflowTickColor,
    setDoiBadgeColor,
  };
}
