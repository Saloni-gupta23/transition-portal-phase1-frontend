//service/doiService.ts

import { api } from "./api";
import type { RagStatus } from "@/components/doi-gantt/RagStatusCell";

type RagValue = "green" | "amber" | "red" | null;

export interface ApiDOIWorkflow {
  id: number;
  doi_stage_id: number;
  workflow_seq: number;
  workflow_label: string;
  is_completed: boolean;
  start_date: string | null;
  end_date: string | null;
  milestone_type: "milestone" | "golive" | "monitoring" | null;
  rag_status: RagStatus;
  tick_color: RagValue;
  updated_by: number | null;
  updated_at: string;
}

export interface ApiDOIStage {
  id: number;
  transition_id: number;
  stage_no: number;
  stage_key: string;
  stage_title: string;
  start_date: string | null;
  end_date: string | null;
  results_text: string | null;
  next_steps_text: string | null;
  critical_points_text: string | null;
  completion_pct: number;
  is_submitted: boolean;
  badge_color: RagValue;
  workflows: ApiDOIWorkflow[];
}

/**
 * `null` clears the column; omitting a key leaves it untouched. Sending
 * `undefined` for a blank date meant a cleared stage date was dropped from the
 * JSON body and silently kept its old value.
 */
export interface UpdateDOIStagePayload {
  start_date?: string | null;
  end_date?: string | null;
  results_text?: string | null;
  next_steps_text?: string | null;
  critical_points_text?: string | null;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

/**
 * `is_completed` and `is_submitted` are TINYINT(1) columns, and mysql2 returns
 * TINYINT as a NUMBER — so the API actually sends 0/1, not true/false, and the
 * interfaces above were lying (TypeScript cannot catch that across a network
 * boundary).
 *
 * Anything that read a workflow and posted the value straight back was sending
 * `complete: 0`, which the API rejected with "complete (boolean) is required."
 * Normalising here means the rest of the app really does get booleans.
 */
export function normalizeStage(stage: ApiDOIStage): ApiDOIStage {
  return {
    ...stage,
    is_submitted: Boolean(stage.is_submitted),
    workflows: (stage.workflows ?? []).map((wf) => ({
      ...wf,
      is_completed: Boolean(wf.is_completed),
    })),
  };
}

export const doiService = {
  getAllStages: async (
    transitionId: number | string,
  ): Promise<ApiDOIStage[]> => {
    const res = await api.get<ApiResponse<ApiDOIStage[]>>(
      `/transitions/${transitionId}/doi`,
    );
    return (res.data ?? []).map(normalizeStage);
  },

  getStage: async (
    transitionId: number | string,
    stageKey: string,
  ): Promise<ApiDOIStage> => {
    const res = await api.get<ApiResponse<ApiDOIStage>>(
      `/transitions/${transitionId}/doi/stages/${stageKey}`,
    );
    return normalizeStage(res.data);
  },

  updateStage: async (
    transitionId: number | string,
    stageKey: string,
    payload: UpdateDOIStagePayload,
  ): Promise<ApiDOIStage> => {
    const res = await api.put<ApiResponse<ApiDOIStage>>(
      `/transitions/${transitionId}/doi/stages/${stageKey}`,
      payload,
    );
    return normalizeStage(res.data);
  },

  toggleWorkflow: async (
    transitionId: number | string,
    stageKey: string,
    workflowSeq: number,
    complete: boolean,
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/workflows/${workflowSeq}`,
      // Coerced so a 0/1 that slipped through from an un-normalised source is
      // still sent as a real boolean.
      { complete: Boolean(complete) },
    );
  },

  updateWorkflowDates: async (
    transitionId: number | string,
    stageKey: string,
    workflowSeq: number,
    startDate: string | null,
    endDate: string | null,
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/workflows/${workflowSeq}/dates`,
      { start_date: startDate, end_date: endDate },
    );
  },

  setMilestone: async (
    transitionId: number | string,
    stageKey: string,
    workflowSeq: number,
    milestoneType: "milestone" | "golive" | "monitoring" | null,
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/workflows/${workflowSeq}/milestone`,
      { milestone_type: milestoneType },
    );
  },

  setRagStatus: async (
    transitionId: number | string,
    stageKey: string,
    workflowSeq: number,
    ragStatus: RagStatus,
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/workflows/${workflowSeq}/rag`,
      { rag_status: ragStatus },
    );
  },

  setTickColor: async (
    transitionId: number | string,
    stageKey: string,
    workflowSeq: number,
    tickColor: RagValue,
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/workflows/${workflowSeq}/tick-color`,
      { tick_color: tickColor },
    );
  },

  // ── NEW: set badge_color on a doi_stage ──────────────────────────────────
  //
  // `syncWorkflowRag` mirrors the DOI status onto rag_status of every workflow
  // in the stage, i.e. onto the Gantt STATUS column for that DOI's rows.
  setBadgeColor: async (
    transitionId: number | string,
    stageKey: string,
    badgeColor: RagValue,
    syncWorkflowRag = false,
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/badge-color`,
      { badge_color: badgeColor, sync_workflow_rag: syncWorkflowRag },
    );
  },

  submitStage: async (
    transitionId: number | string,
    stageKey: string,
  ): Promise<void> => {
    await api.post(
      `/transitions/${transitionId}/doi/stages/${stageKey}/submit`,
      {},
    );
  },
};
