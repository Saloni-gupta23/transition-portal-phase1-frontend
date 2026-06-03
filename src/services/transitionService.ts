// services/transitionService.ts
import { api } from "./api";

export interface ApiTransition {
  id: number;
  transition_code: string;
  service_title: string;
  unit: string;
  vertical: string;
  service_area: string;
  job_position: string;
  ssc_type: string;
  status: string;
  overall_status: string;
  planned_start_date: string;
  planned_end_date: string;
  required_fte: number | null;
  capacity_type: string;
  current_doi: number;
  responsible_tssc_user_id: number | null;
  responsible_hq_name: string;
  results_text: string;
  next_steps_text: string;
  critical_points_text: string;
  owner_name: string;
  gantt_rag_status: "green" | "amber" | "red" | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface DropdownOptions {
  units: string[];
  verticals: string[];
  serviceAreas: string[];
  sscTypes: string[];
  capacityTypes: string[];
  overallStatuses: string[];
  ragOptions: string[];
  verticalsBySSC: Record<string, string[]>;
  serviceAreasBySSC: Record<string, string[]>;
}

export interface ApiUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
}

export interface CreateTransitionPayload {
  unit?: string;
  vertical?: string;
  service_area?: string;
  job_position?: string;
  ssc_type?: string;
  required_fte?: number;
  capacity_type?: string;
  planned_start_date?: string;
  planned_end_date?: string;
  overall_status?: string;
  responsible_hq_name?: string;
  responsible_tssc_user_id?: number;
  doiPlan?: Record<
    string,
    { startDate: string; endDate: string; checked?: Record<number, boolean> }
  >;
}

export interface UpdateTransitionPayload {
  unit?: string;
  vertical?: string;
  service_area?: string;
  job_position?: string;
  ssc_type?: string;
  required_fte?: number;
  capacity_type?: string;
  planned_start_date?: string;
  planned_end_date?: string;
  overall_status?: string;
  responsible_hq_name?: string;
  responsible_tssc_user_id?: number;
  results_text?: string;
  next_steps_text?: string;
  critical_points_text?: string;
  current_doi?: number;
  gantt_rag_status?: "green" | "amber" | "red" | null;
}

export interface TransitionFilters {
  ssc_type?: string;
  status?: string;
  q?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const transitionService = {
  getDropdownOptions: async (): Promise<DropdownOptions> => {
    const res = await api.get<ApiResponse<DropdownOptions>>(
      "/transitions/dropdown-options"
    );
    return res.data;
  },

  getUsersList: async (): Promise<ApiUser[]> => {
    const res = await api.get<ApiResponse<ApiUser[]>>(
      "/transitions/users-list"
    );
    return res.data;
  },

  getAll: async (filters?: TransitionFilters): Promise<ApiTransition[]> => {
    const res = await api.get<ApiResponse<ApiTransition[]>>(
      "/transitions",
      filters as Record<string, string>
    );
    return res.data;
  },

  getArchived: async (
    filters?: TransitionFilters
  ): Promise<ApiTransition[]> => {
    const res = await api.get<ApiResponse<ApiTransition[]>>(
      "/transitions/archived",
      filters as Record<string, string>
    );
    return res.data;
  },

  getOne: async (id: number | string): Promise<ApiTransition> => {
    const res = await api.get<ApiResponse<ApiTransition>>(`/transitions/${id}`);
    return res.data;
  },

  create: async (payload: CreateTransitionPayload): Promise<{ id: number }> => {
    const res = await api.post<ApiResponse<{ id: number }>>(
      "/transitions",
      payload
    );
    return res.data;
  },

  update: async (
    id: number | string,
    payload: UpdateTransitionPayload
  ): Promise<void> => {
    await api.put(`/transitions/${id}`, payload);
  },

  // ── NEW: set gantt RAG status on a transition ────────────────────────────
  setGanttRag: async (
    id: number | string,
    ragStatus: "green" | "amber" | "red" | null
  ): Promise<void> => {
    await api.patch(`/transitions/${id}/gantt-rag`, {
      gantt_rag_status: ragStatus,
    });
  },

  changeStatus: async (id: number | string, status: string): Promise<void> => {
    await api.patch(`/transitions/${id}/status`, { status });
  },

  archive: async (id: number | string): Promise<void> => {
    await api.patch(`/transitions/${id}/archive`, {});
  },

  restore: async (id: number | string): Promise<void> => {
    await api.patch(`/transitions/${id}/restore`, {});
  },
};
