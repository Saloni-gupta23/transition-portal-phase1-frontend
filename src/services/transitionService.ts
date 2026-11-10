// services/transitionService.ts
import { api } from "./api";

export type RagValue = "green" | "amber" | "red" | null;
export type YesNoTbd = "Yes" | "No" | "TBD" | "";

/**
 * Mirrors the `transitions` row returned by the API.
 *
 * The hiring fields and `rag_status` were read all over the app but missing
 * from this interface, which produced 20 of the project's TypeScript errors.
 */
export interface ApiTransition {
  id: number;
  transition_code: string;
  service_title: string;
  unit: string | null;
  vertical: string | null;
  service_area: string | null;
  job_position: string | null;
  ssc_type: string;
  status: string;
  overall_status: string;
  rag_status: string | null;
  planned_start_date: string | null;
  go_live_planned_date: string | null;
  // ── Capacity / hiring fields ──────────────────────────────────────────────
  fte_release_date: string | null;
  start_date_as_per_release: string | null;
  agreement_date_to_hire_by_hq: string | null;
  fte_joining_date: string | null;
  candidate_name: string | null;
  hiring_inline_with_hq_requirement: string | null;
  // ──────────────────────────────────────────────────────────────────────────
  required_fte: number | null;
  capacity_type: string | null;
  current_doi: number;
  responsible_tssc_user_id: number | null;
  responsible_ssc_name: string | null;
  responsible_hq_name: string | null;
  results_text: string | null;
  next_steps_text: string | null;
  critical_points_text: string | null;
  // ── Official tracking sheet columns ───────────────────────────────────────
  ref_id: string | null;
  uniq_id: string | null;
  go_live_actual_date: string | null;
  re: string | null;
  transition_year: string | null;
  // ──────────────────────────────────────────────────────────────────────────
  owner_name: string | null;
  support_name?: string | null;
  gantt_rag_status: RagValue;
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
  /** Subset of overallStatuses valid for a brand-new transition. */
  creatableStatuses?: string[];
  ragOptions: string[];
  yesNoOptions?: string[];
  verticalsBySSC: Record<string, string[]>;
  serviceAreasBySSC: Record<string, string[]>;
  /**
   * Every vertical that narrows its own service areas, across all SSC types.
   * Prefer this over the two per-SSC maps below — see lib/serviceAreaOptions.
   */
  serviceAreasByVertical?: Record<string, string[]>;
  /** @deprecated Superseded by serviceAreasByVertical; kept for older APIs. */
  serviceAreasByTSSCVertical?: Record<string, string[]>;
  /** @deprecated Superseded by serviceAreasByVertical. */
  serviceAreasByITSSCVertical?: Record<string, string[]>;
}

export interface ApiUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
}

/**
 * Fields a client may set on create/update.
 *
 * Nullable columns are typed `| null` so a cleared field can actually be sent.
 * The API distinguishes the two: an omitted key leaves the column alone, while
 * `null` writes NULL. Passing `undefined` for a blank input meant the key was
 * dropped by JSON.stringify and nothing could ever be un-set.
 *
 * `ssc_type` and `overall_status` are deliberately not nullable — both are
 * NOT NULL in the schema.
 */
interface TransitionWritableFields {
  unit?: string | null;
  vertical?: string | null;
  service_area?: string | null;
  job_position?: string | null;
  ssc_type?: string;
  required_fte?: number | null;
  capacity_type?: string | null;
  planned_start_date?: string | null;
  go_live_planned_date?: string | null;
  fte_release_date?: string | null;
  start_date_as_per_release?: string | null;
  agreement_date_to_hire_by_hq?: string | null;
  fte_joining_date?: string | null;
  candidate_name?: string | null;
  hiring_inline_with_hq_requirement?: string | null;
  overall_status?: string;
  rag_status?: string | null;
  responsible_hq_name?: string | null;
  responsible_tssc_user_id?: number | null;
  responsible_ssc_name?: string | null;
  ref_id?: string | null;
  uniq_id?: string | null;
  go_live_actual_date?: string | null;
  re?: string | null;
  transition_year?: string | null;
}

export interface DoiPlanStage {
  startDate?: string;
  endDate?: string;
  checked?: Record<number, boolean>;
  workflowDates?: Record<number, { startDate: string; endDate: string }>;
  badgeColor?: RagValue;
}

export interface CreateTransitionPayload extends TransitionWritableFields {
  doiPlan?: Record<string, DoiPlanStage>;
}

export interface UpdateTransitionPayload extends TransitionWritableFields {
  results_text?: string;
  next_steps_text?: string;
  critical_points_text?: string;
  current_doi?: number;
  gantt_rag_status?: RagValue;
}

/** One spreadsheet row, already normalised by lib/transitionImport. */
export interface ImportTransitionRow extends UpdateTransitionPayload {
  /** Sheet row number, echoed back in the result so errors can be located. */
  row: number;
  /** "Responsible SSC" as written in the sheet; kept as text if no user matches. */
  owner_name?: string;
  /** Stage dates and ticked workflows from a legacy tracking sheet. */
  doiPlan?: Record<string, DoiPlanStage>;
}

export interface ImportTransitionsResult {
  imported: { row: number; id: number }[];
  failed: { row: number; errors: string[] }[];
  warnings: { row: number; message: string }[];
  /** Row matched an existing transition and overwrote `existing` (a transition code). */
  replaced: { row: number; id: number; existing: string }[];
  /** Dry run only: what this batch would create. Send it back with the next one. */
  seen?: ImportSeenRow[];
}

/** A row an earlier dry-run batch would create. */
export interface ImportSeenRow {
  key: string;
  uniq_id: string | null;
}

/** What the sheet has columns for, so a replace can tell blank from absent. */
export interface ImportSheetColumns {
  fields: string[];
  doi: boolean;
}

export interface TransitionFilters {
  ssc_type?: string;
  status?: string;
  q?: string;
  /** Callers previously cast to Record<string,string> at each call site. */
  [key: string]: string | number | boolean | undefined;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const TRANSITIONS_CHANGED_EVENT = "transitions:changed";

/** Tells the sidebar counters (and anything else listening) to refetch. */
function notifyTransitionsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(TRANSITIONS_CHANGED_EVENT));
  }
}

export const transitionService = {
  getDropdownOptions: async (): Promise<DropdownOptions> => {
    const res = await api.get<ApiResponse<DropdownOptions>>(
      "/transitions/dropdown-options",
    );
    return res.data;
  },

  getUsersList: async (): Promise<ApiUser[]> => {
    const res = await api.get<ApiResponse<ApiUser[]>>(
      "/transitions/users-list",
    );
    return res.data;
  },

  getAll: async (filters?: TransitionFilters): Promise<ApiTransition[]> => {
    const res = await api.get<ApiResponse<ApiTransition[]>>(
      "/transitions",
      filters,
    );
    return res.data;
  },

  getArchived: async (
    filters?: TransitionFilters,
  ): Promise<ApiTransition[]> => {
    const res = await api.get<ApiResponse<ApiTransition[]>>(
      "/transitions/archived",
      filters,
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
      payload,
    );
    notifyTransitionsChanged();
    return res.data;
  },

  /**
   * At most 200 rows per call — callers batch larger sheets. With `dryRun`
   * nothing is written; the result says which rows would replace an existing
   * transition. Nothing from earlier batches is saved in that case either, so
   * `seen` passes on what they reported.
   */
  importRows: async (
    rows: ImportTransitionRow[],
    {
      dryRun = false,
      seen = [],
      sheetColumns,
    }: {
      dryRun?: boolean;
      seen?: ImportSeenRow[];
      sheetColumns?: ImportSheetColumns;
    } = {},
  ): Promise<ImportTransitionsResult> => {
    const res = await api.post<ApiResponse<ImportTransitionsResult>>(
      "/transitions/import",
      { rows, dryRun, seen, sheetColumns },
    );
    if (!dryRun) notifyTransitionsChanged();
    return res.data;
  },

  update: async (
    id: number | string,
    payload: UpdateTransitionPayload,
  ): Promise<void> => {
    await api.put(`/transitions/${id}`, payload);
    notifyTransitionsChanged();
  },

  setGanttRag: async (
    id: number | string,
    ragStatus: RagValue,
  ): Promise<void> => {
    await api.patch(`/transitions/${id}/gantt-rag`, {
      gantt_rag_status: ragStatus,
    });
  },

  changeStatus: async (
    id: number | string,
    status: string,
    previousStatus?: string,
  ): Promise<void> => {
    await api.patch(`/transitions/${id}/status`, { status });
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        previousStatus
          ? new CustomEvent(TRANSITIONS_CHANGED_EVENT, {
              detail: { previousStatus, status },
            })
          : new Event(TRANSITIONS_CHANGED_EVENT),
      );
    }
  },

  archive: async (id: number | string): Promise<void> => {
    await api.patch(`/transitions/${id}/archive`, {});
    notifyTransitionsChanged();
  },

  restore: async (id: number | string): Promise<void> => {
    await api.patch(`/transitions/${id}/restore`, {});
    notifyTransitionsChanged();
  },
};
