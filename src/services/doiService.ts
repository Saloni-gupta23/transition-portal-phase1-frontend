import { api } from "./api";

export interface ApiDOIWorkflow {
  id: number;
  doi_stage_id: number;
  workflow_seq: number;
  workflow_label: string;
  is_completed: boolean;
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

  // workflowSeq is the workflow_seq number (1-based)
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
