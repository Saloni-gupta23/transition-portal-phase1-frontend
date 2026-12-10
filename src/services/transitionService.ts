// services/transitionService.ts
import { api, saveFile } from "./api";
import type { ApiDOIStage } from "./doiService";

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
  /** Only in list responses requested with `include: "doi"`. */
  doi_stages?: ApiDOIStage[];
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

/** One spreadsheet row, as the server's parser normalised it. */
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
}

/** A whole-sheet import: `failed` also lists rows the parser rejected. */
export interface ImportFileResult extends ImportTransitionsResult {
  /** Data rows in the sheet. */
  total: number;
}

export interface ImportPreviewRow {
  data: ImportTransitionRow;
  /** The row will be skipped. */
  errors: string[];
  /** Imported anyway, but worth a look. */
  warnings: string[];
  /** Code of the existing transition this row will overwrite. */
  replaces: string | null;
}

/** Dry run of a whole sheet: what an import would do, row by row. */
export interface ImportPreview {
  sheetName: string;
  rows: ImportPreviewRow[];
  /** Headers that matched nothing and were ignored. */
  unknownHeaders: string[];
  /** SSC Type read from the sheet's title rows, applied to rows without one. */
  sheetSSC: string | null;
  /** Number of DOI workflow columns recognised (legacy tracking layout). */
  workflowColumns: number;
}

/** A large sheet is parsed and matched against every transition. */
const IMPORT_PREVIEW_TIMEOUT = 2 * 60_000;
/** Saving writes ~30 rows per sheet row, all in this one request. */
const IMPORT_SAVE_TIMEOUT = 10 * 60_000;
/** A full export reads every transition with its DOI data. */
const EXPORT_TIMEOUT = 5 * 60_000;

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

// ── ✅ NAYA - Backend ab ye shape bhejta hai ──
export interface SidebarCounts {
  total: number;
  TSSC: number;
  CSSC: number;
  ITSSC: number;
}

/** GET /transitions/counts: SSC counts exclude Hold and Cancelled. */
export interface TransitionCounts extends SidebarCounts {
  hold: number;
  cancelled: number;
}

export interface TransitionsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface GetAllResult {
  data: ApiTransition[];
  pagination: TransitionsPagination;
  counts: SidebarCounts;
}

export const TRANSITIONS_CHANGED_EVENT = "transitions:changed";

/** Tells the sidebar counters (and anything else listening) to refetch. */
function notifyTransitionsChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(TRANSITIONS_CHANGED_EVENT));
  }
}

// Backend kabhi purana array bhej de, kabhi naya object - dono ko ek jaisa bana do
function normalizeListResponse(payload: any): GetAllResult {
  // Case 1: Purana backend - seedha array
  if (Array.isArray(payload)) {
    return {
      data: payload,
      pagination: { page: 1, limit: payload.length, total: payload.length, totalPages: 1 },
      counts: { total: payload.length, TSSC: 0, CSSC: 0, ITSSC: 0 },
    };
  }
  // Case 2: Naya backend - { data: [...], pagination, counts }
  // Case 3: Naya backend - { transitions: [...], pagination, counts }
  const rows = payload?.data ?? payload?.transitions ?? [];
  const pagination = payload?.pagination ?? {
    page: 1,
    limit: rows.length,
    total: rows.length,
    totalPages: 1,
  };
  const counts = payload?.counts ?? {
    total: pagination.total ?? rows.length,
    TSSC: 0,
    CSSC: 0,
    ITSSC: 0,
  };
  return { data: Array.isArray(rows) ? rows : [], pagination, counts };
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

  // ✅ FIXED - Ab GetAllResult return karega, sirf array nahi
  // Isliye AppLayout ko counts milenge, Dashboard ko pagination.total milega
  getAll: async (filters?: TransitionFilters): Promise<GetAllResult> => {
    const res = await api.get<ApiResponse<any>>(
      "/transitions",
      filters,
    );
    return normalizeListResponse(res.data);
  },

  /**
   * Downloads the server-built .xlsx export (Transitions, DOI Progress and
   * Workflow Detail sheets). Same filters and scope as getAll.
   */
  exportExcel: async (
    filters: TransitionFilters & { archived?: boolean } = {},
  ): Promise<void> => {
    const { archived, ...rest } = filters;
    const file = await api.download(
      "/transitions/export",
      { ...rest, archived: archived ? "true" : undefined } as Record<
        string,
        string | number | boolean | undefined
      >,
      EXPORT_TIMEOUT,
    );
    saveFile(file, archived ? "PxC_Archived_Transitions.xlsx" : "PxC_Transitions.xlsx");
  },

  /** Downloads one transition as .xlsx. */
  exportOne: async (id: number | string): Promise<void> => {
    const file = await api.download(`/transitions/${id}/export`);
    saveFile(file, `transition_${id}.xlsx`);
  },

  /** Downloads the blank import template. */
  downloadImportTemplate: async (): Promise<void> => {
    const file = await api.download("/transitions/import/template");
    saveFile(file, "PxC_Transitions_Import_Template.xlsx");
  },

  /** Sidebar counts in one request, scoped like the list. */
  getCounts: async (): Promise<TransitionCounts> => {
    const res = await api.get<ApiResponse<TransitionCounts>>(
      "/transitions/counts",
    );
    return res.data;
  },

  getArchived: async (
    filters?: TransitionFilters,
  ): Promise<GetAllResult> => {
    const res = await api.get<ApiResponse<any>>(
      "/transitions/archived",
      filters,
    );
    return normalizeListResponse(res.data);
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
   * Uploads a workbook; the server parses, checks and imports it in one
   * request. With `dryRun` nothing is saved and the result is the preview.
   */
  importFile: async <D extends boolean>(
    file: File,
    { dryRun }: { dryRun: D },
  ): Promise<D extends true ? ImportPreview : ImportFileResult> => {
    const form = new FormData();
    form.append("file", file);
    if (dryRun) form.append("dryRun", "true");
    const res = await api.upload<
      ApiResponse<D extends true ? ImportPreview : ImportFileResult>
    >(
      "/transitions/import/file",
      form,
      dryRun ? IMPORT_PREVIEW_TIMEOUT : IMPORT_SAVE_TIMEOUT,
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