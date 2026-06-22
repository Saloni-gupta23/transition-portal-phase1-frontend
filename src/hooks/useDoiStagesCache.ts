import { useState, useCallback } from "react";
import { doiService, type ApiDOIStage } from "@/services/doiService";

type RagValue = "green" | "amber" | "red" | null;
type MilestoneType = "milestone" | "golive" | "monitoring" | null;

type Cache = Record<number, ApiDOIStage[]>;

// ─── Gantt milestone type per stage ──────────────────────────────────────────
const STAGE_MILESTONE_TYPE: Record<string, MilestoneType> = {
  "strategic-planning": "milestone",
  budget: "milestone",
  "operative-planning": "milestone",
  execution: "golive",
  monitoring: "monitoring",
};

// ─── DOI-4 Gantt row groupings (workflow_seq → Gantt row index) ───────────────
// From constants.ts EXECUTION_GANTT_ROWS:
//   row 0: Recruiting                          → seqs [1]
//   row 1: Preparation of training material... → seqs [2]
//   row 2: Preparation of process documentation→ seqs [3]
//   row 3: Onboarding / Training / KT / Cut-over→ seqs [4, 5]
//   row 4: Hypercare / Stabilization / KPI     → seqs [6, 7]
const EXECUTION_GROUPS: number[][] = [[1], [2], [3], [4, 5], [6, 7]];

// ─── Helpers ──────────────────────────────────────────────────────────────────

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

function patchWorkflowMany(
  cache: Cache,
  apiId: number,
  stageKey: string,
  patches: Array<{
    seq: number;
    patch: Partial<ApiDOIStage["workflows"][number]>;
  }>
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

/**
 * Derive the badge color for a stage from its workflow tick colors.
 *
 * Rules (applies to all stages):
 *   - All workflows green                → "green"  (stage complete / on track)
 *   - Any workflow red (none green-only) → "red"    (blocked)
 *   - Any workflow amber                 → "amber"  (at risk)
 *   - All workflows null/unset           → null     (not started)
 *   - Mixed green + amber                → "amber"
 *   - Mixed green + red                  → "red"
 */
function deriveBadgeColor(
  workflows: ApiDOIStage["workflows"],
  workflowSeqs: number[] // which seqs to consider (all for most stages)
): RagValue {
  const relevant = workflows.filter((w) =>
    workflowSeqs.includes(w.workflow_seq)
  );
  if (relevant.length === 0) return null;

  const colors = relevant.map((w) => w.tick_color as RagValue);
  const hasRed = colors.some((c) => c === "red");
  const hasAmber = colors.some((c) => c === "amber");
  const hasGreen = colors.some((c) => c === "green");
  const allGreen = colors.every((c) => c === "green");
  const allNull = colors.every((c) => !c);

  if (allNull) return null;
  if (allGreen) return "green";
  if (hasRed) return "red";
  if (hasAmber) return "amber";
  if (hasGreen) return "green"; // partial green, no red/amber
  return null;
}

/**
 * Derive the rag_status for a DOI-4 Gantt row from its grouped workflow tick colors.
 * Each Gantt row maps to one or more workflow_seqs.
 */
function deriveGroupRagStatus(
  workflows: ApiDOIStage["workflows"],
  seqs: number[]
): RagValue {
  return deriveBadgeColor(workflows, seqs);
}

// ─────────────────────────────────────────────────────────────────────────────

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
  // Sets tick_color on a workflow AND automatically:
  //   1. Syncs rag_status = same color on the same workflow (Gantt STATUS col)
  //   2. For DOI-4 (execution): also syncs rag_status on ALL workflows in the
  //      same Gantt row group (e.g. setting WF-4 also updates WF-5 rag_status
  //      since they share the "Onboarding/Training" Gantt row)
  //   3. Re-derives the stage badge_color from ALL workflow tick colors and
  //      saves it to doi_stages.badge_color
  //   4. If badge_color changed → also sets milestone_type on WF-1 for Gantt
  //      triangle marker
  // ─────────────────────────────────────────────────────────────────────────
  const setWorkflowTickColor = useCallback(
    async (
      projectId: string,
      stageKey: string,
      wpId: number,
      color: RagValue
    ) => {
      const apiId = Number(projectId);
      const stages = cache[apiId];
      const stage = stages?.find((s) => s.stage_key === stageKey);
      if (!stage) return;

      // ── Step 1: build updated workflows array with new tick_color ─────────
      const updatedWorkflows = stage.workflows.map((w) =>
        w.workflow_seq === wpId
          ? { ...w, tick_color: color, rag_status: color }
          : w
      );

      // ── Step 2: for DOI-4, find the Gantt group and sync rag_status ───────
      let groupSyncs: Array<{ seq: number; ragStatus: RagValue }> = [];
      if (stageKey === "execution") {
        const group = EXECUTION_GROUPS.find((g) => g.includes(wpId));
        if (group && group.length > 1) {
          // Derive group RAG from the updated workflows
          const groupRag = deriveGroupRagStatus(updatedWorkflows, group);
          groupSyncs = group
            .filter((seq) => seq !== wpId)
            .map((seq) => ({ seq, ragStatus: groupRag }));
        }
      }

      // ── Step 3: derive new badge_color from all workflow tick_colors ───────
      const allSeqs = stage.workflows.map((w) => w.workflow_seq);
      const newBadgeColor = deriveBadgeColor(updatedWorkflows, allSeqs);
      const oldBadgeColor = stage.badge_color as RagValue;
      const badgeChanged = newBadgeColor !== oldBadgeColor;

      // ── Step 4: if badge changed, derive milestone_type ───────────────────
      const milestoneType: MilestoneType = newBadgeColor
        ? (STAGE_MILESTONE_TYPE[stageKey] ?? "milestone")
        : null;

      // ── Optimistic local update ────────────────────────────────────────────
      const allPatches = [
        { seq: wpId, patch: { tick_color: color, rag_status: color } },
        ...groupSyncs.map(({ seq, ragStatus }) => ({
          seq,
          patch: { rag_status: ragStatus } as Partial<
            ApiDOIStage["workflows"][number]
          >,
        })),
        ...(badgeChanged
          ? [
              {
                seq: 1,
                patch: { milestone_type: milestoneType } as Partial<
                  ApiDOIStage["workflows"][number]
                >,
              },
            ]
          : []),
      ];

      setCache((prev) => {
        let next = patchWorkflowMany(prev, apiId, stageKey, allPatches);
        if (badgeChanged) {
          next = patchStage(next, apiId, stageKey, {
            badge_color: newBadgeColor,
          } as any);
        }
        return next;
      });
      setDoiRefresh((v) => v + 1);

      // ── Persist to DB ──────────────────────────────────────────────────────
      try {
        // 1. Save tick_color on the clicked workflow
        await doiService.setTickColor(apiId, stageKey, wpId, color);

        // 2. Save rag_status on the clicked workflow (Gantt STATUS col)
        await doiService.setRagStatus(apiId, stageKey, wpId, color);

        // 3. Sync rag_status on grouped workflows (DOI-4 Gantt rows)
        for (const { seq, ragStatus } of groupSyncs) {
          await doiService.setRagStatus(apiId, stageKey, seq, ragStatus);
        }

        // 4. Save new badge_color on the stage (dashboard DOI badge tick)
        if (badgeChanged) {
          await doiService.setBadgeColor(apiId, stageKey, newBadgeColor);

          // 5. Save milestone_type on WF-1 (Gantt triangle marker)
          await doiService.setMilestone(apiId, stageKey, 1, milestoneType);
        }
      } catch (err) {
        console.error("setWorkflowTickColor failed:", err);
        // Revert from server
        try {
          const fresh = await doiService.getAllStages(apiId);
          setCache((prev) => ({ ...prev, [apiId]: fresh }));
        } catch {}
        setDoiRefresh((v) => v + 1);
      }
    },
    [cache]
  );

  // ─────────────────────────────────────────────────────────────────────────
  // setDoiBadgeColor — now only called manually if user explicitly overrides
  // In normal flow, badge is auto-derived from workflow tick colors above.
  // Kept for backwards compatibility with any direct badge clicks.
  // ─────────────────────────────────────────────────────────────────────────
  const setDoiBadgeColor = useCallback(
    async (projectId: string, stageKey: string, color: RagValue) => {
      const apiId = Number(projectId);
      const milestoneType: MilestoneType = color
        ? (STAGE_MILESTONE_TYPE[stageKey] ?? "milestone")
        : null;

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
        await doiService.setBadgeColor(apiId, stageKey, color);
        await doiService.setMilestone(apiId, stageKey, 1, milestoneType);
      } catch (err) {
        console.error("setDoiBadgeColor failed:", err);
        try {
          const fresh = await doiService.getAllStages(apiId);
          setCache((prev) => ({ ...prev, [apiId]: fresh }));
        } catch {}
        setDoiRefresh((v) => v + 1);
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
