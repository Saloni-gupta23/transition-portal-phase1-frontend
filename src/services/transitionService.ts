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
  rag_status: string;
  planned_start_date: string;
  cutover_date: string;
  hypercare_start_date: string;
  hypercare_end_date: string;
  required_fte: number;
  capacity_type: string;
  current_doi: number;
  responsible_tssc_user_id: number;
  responsible_hq_name: string;
  results_text: string;
  next_steps_text: string;
  critical_points_text: string;
  owner_name: string;
  support_name: string;
  created_at: string;
  updated_at: string;
}

export interface CreateTransitionPayload {
  unit: string;
  vertical: string;
  service_area: string;
  job_position: string;
  ssc_type: string;
  required_fte: number;
  capacity_type: string;
  planned_start_date: string;
  overall_status: string;
  responsible_hq_name: string;
  responsible_tssc_user_id?: number;
  notes?: string;
  doiPlan?: Record<
    string,
    {
      startDate: string;
      endDate: string;
      checked?: Record<number, boolean>;
    }
  >;
}

export interface TransitionFilters {
  ssc_type?: string;
  status?: string;
  vertical?: string;
  unit?: string;
  q?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const transitionService = {
  getAll: async (filters?: TransitionFilters): Promise<ApiTransition[]> => {
    const res = await api.get<ApiResponse<ApiTransition[]>>(
      "/transitions",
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
    payload: Partial<CreateTransitionPayload>
  ): Promise<void> => {
    await api.put(`/transitions/${id}`, payload);
  },

  changeStatus: async (id: number | string, status: string): Promise<void> => {
    await api.patch(`/transitions/${id}/status`, { status });
  },
};
