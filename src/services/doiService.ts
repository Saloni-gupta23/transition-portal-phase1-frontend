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

export interface UpdateDOIStagePayload {
  start_date?: string;
  end_date?: string;
  results_text?: string;
  next_steps_text?: string;
  critical_points_text?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const doiService = {
  getAllStages: async (
    transitionId: number | string
  ): Promise<ApiDOIStage[]> => {
    const res = await api.get<ApiResponse<ApiDOIStage[]>>(
      `/transitions/${transitionId}/doi`
    );
    return res.data;
  },

  getStage: async (
    transitionId: number | string,
    stageKey: string
  ): Promise<ApiDOIStage> => {
    const res = await api.get<ApiResponse<ApiDOIStage>>(
      `/transitions/${transitionId}/doi/stages/${stageKey}`
    );
    return res.data;
  },

  updateStage: async (
    transitionId: number | string,
    stageKey: string,
    payload: UpdateDOIStagePayload
  ): Promise<ApiDOIStage> => {
    const res = await api.put<ApiResponse<ApiDOIStage>>(
      `/transitions/${transitionId}/doi/stages/${stageKey}`,
      payload
    );
    return res.data;
  },

  toggleWorkflow: async (
    transitionId: number | string,
    stageKey: string,
    workflowSeq: number,
    complete: boolean
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/workflows/${workflowSeq}`,
      { complete }
    );
  },

  updateWorkflowDates: async (
    transitionId: number | string,
    stageKey: string,
    workflowSeq: number,
    startDate: string | null,
    endDate: string | null
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/workflows/${workflowSeq}/dates`,
      { start_date: startDate, end_date: endDate }
    );
  },

  setMilestone: async (
    transitionId: number | string,
    stageKey: string,
    workflowSeq: number,
    milestoneType: "milestone" | "golive" | "monitoring" | null
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/workflows/${workflowSeq}/milestone`,
      { milestone_type: milestoneType }
    );
  },

  setRagStatus: async (
    transitionId: number | string,
    stageKey: string,
    workflowSeq: number,
    ragStatus: RagStatus
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/workflows/${workflowSeq}/rag`,
      { rag_status: ragStatus }
    );
  },

  setTickColor: async (
    transitionId: number | string,
    stageKey: string,
    workflowSeq: number,
    tickColor: RagValue
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/workflows/${workflowSeq}/tick-color`,
      { tick_color: tickColor }
    );
  },

  // ── NEW: set badge_color on a doi_stage ──────────────────────────────────
  setBadgeColor: async (
    transitionId: number | string,
    stageKey: string,
    badgeColor: RagValue
  ): Promise<void> => {
    await api.patch(
      `/transitions/${transitionId}/doi/stages/${stageKey}/badge-color`,
      { badge_color: badgeColor }
    );
  },

  submitStage: async (
    transitionId: number | string,
    stageKey: string
  ): Promise<void> => {
    await api.post(
      `/transitions/${transitionId}/doi/stages/${stageKey}/submit`,
      {}
    );
  },
};
