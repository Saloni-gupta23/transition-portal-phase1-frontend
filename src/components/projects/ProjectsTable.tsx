// src/components/projects/ProjectsTable.tsx - PURA CODE - FIXED
import * as React from "react";
import { Minus, Plus } from "lucide-react";
import { ProjectRow } from "@/components/projects/ProjectRow";
import {
  DOI_COLUMNS,
  type DOIColumn,
} from "@/components/projects/projects.constants";
import { DOI_STAGES } from "@/data/doiData";
import type { Project } from "@/data/mock";
import type { getStagePageData } from "@/data/doiStageData";
import { StickyScrollX } from "@/components/StickyScrollX";
import { RespSscFilter } from "@/components/projects/RespSscFilter";

type RagValue = "green" | "amber" | "red" | null;

const TH =
  "border-r border-white/10 px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-left whitespace-nowrap";
const TH_CTR =
  "border-r border-white/10 px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-center whitespace-nowrap";

const LEADING_COLUMN_COUNT = 19;

const DOI_DATE_HEADER_BG = "#0d8f9b";
const DOI_WF_HEADER_BG = "#e6f4f5";

type ProjectFilterKey =
  | "unit"
  | "sscType"
  | "vertical"
  | "serviceArea"
  | "jobPosition"
  | "responsibleSSC"
  | "responsibleHQ"
  | "requiredFTE"
  | "capacityType"
  | "agreementDateToHireByHQ"
  | "hiringInlineWithHQRequirement";

type ProjectFilters = Partial<Record<ProjectFilterKey, string[] | null>>;

const pick = (project: any, ...keys: string[]) => {
  for (const k of keys) {
    const v = project?.[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") return String(v);
  }
  return "";
};

const PROJECT_FILTER_GETTERS: Record<
  ProjectFilterKey,
  (project: Project) => string
> = {
  unit: (project) => pick(project, "unit"),
  sscType: (project) => pick(project, "sscType", "ssc_type", "ssc"),
  vertical: (project) => pick(project, "vertical"),
  serviceArea: (project) => pick(project, "serviceArea", "service_area"),
  jobPosition: (project) => pick(project, "jobPosition", "job_position"),
  responsibleSSC: (project) => pick(project, "owner_name", "responsibleSSC", "responsible_ssc"),
  responsibleHQ: (project) => pick(project, "responsibleHQ", "responsible_hq"),
  requiredFTE: (project) => pick(project, "requiredFTE", "required_fte", "fte"),
  capacityType: (project) => pick(project, "capacityType", "capacity_type"),
  agreementDateToHireByHQ: (project) => pick(project, "agreementDateToHireByHQ", "agreement_date_to_hire_by_hq", "agreementDateToHire"),
  hiringInlineWithHQRequirement: (project) =>
    pick(project, "hiringInlineWithHQRequirement", "hiring_inline_with_hq_requirement", "hiringInline"),
};

function normalizeFilterValue(value: any) {
  if (value === undefined || value === null) return "";
  const str = String(value);
  const normalized = str.trim().toLowerCase();
  if (normalized === "yes") return "Yes";
  if (normalized === "no") return "No";
  if (normalized === "tbd") return "TBD";
  return str;
}

interface ProjectsTableProps {
  projects: Project[];
  pageStart?: number;
  expandedStage: string | null;
  expandedIndex: number;
  activeStage: DOIColumn | null;
  activeStageData: ReturnType<typeof getStagePageData>;
  activeStageTitle: string | null;
  setExpandedStage: React.Dispatch<React.SetStateAction<string | null>>;
  canArchive: boolean;
  canCancel: boolean;
  canUpdate: boolean;
  isViewer?: boolean;
  onArchive: (projectId: string) => void;
  onCancel: (projectId: string, previousStatus: string) => void;
  onHold: (projectId: string, previousStatus: string) => void;
  isWorkPackageChecked: (
    projectId: string,
    stageKey: string,
    wpId: number,
  ) => boolean;
  getWorkflowDates: (
    projectId: string,
    stageKey: string,
    wpId: number,
  ) => { startDate: string; endDate: string };
  getWorkflowTickColor: (
    projectId: string,
    stageKey: string,
    wpId: number,
  ) => RagValue;
  getDoiBadgeColor: (projectId: string, stageKey: string) => RagValue;
  getDoiInProgress: (projectId: string, fallback: number) => number;
  getTransitionRagStatus: (projectId: string) => RagValue;
  onToggleWorkPackage: (
    projectId: string,
    stageKey: string,
    wpId: number,
  ) => void;
  onWorkflowDatesUpdated: (
    projectId: string,
    stageKey: string,
    wpId: number,
    start: string,
    end: string,
  ) => void;
  onSetWorkflowTickColor: (
    projectId: string,
    stageKey: string,
    wpId: number,
    color: RagValue,
  ) => void;
  onSetDoiBadgeColor: (
    projectId: string,
    stageKey: string,
    color: RagValue,
  ) => void;
  onYearChange: (projectId: string, year: string) => void;
  onRunningStatusChange: (projectId: string, status: string) => void;
  onSetTransitionRag: (projectId: string, color: RagValue) => void;
  rowKeySeed: number;
  filters: ProjectFilters;
  onFilterChange: (key: ProjectFilterKey, values: string[] | null) => void;
  /** "Search in page" text: filters only the rows already on this page. */
  pageSearch?: string;
}

/** Fields "Search in page" looks at; the same ones the server-wide search uses. */
const PAGE_SEARCH_FIELDS = [
  "transition_code",
  "service_title",
  "unit",
  "vertical",
  "service_area",
  "job_position",
  "responsible_hq_name",
  "responsible_ssc_name",
  "owner_name",
  "candidate_name",
  "uniq_id",
  "ref_id",
] as const;

function matchesPageSearch(project: Project, needle: string) {
  if (!needle) return true;
  const row = project as unknown as Record<string, unknown>;
  return PAGE_SEARCH_FIELDS.some((f) => String(row[f] ?? "").toLowerCase().includes(needle));
}

export function ProjectsTable({
  projects,
  pageStart = 0,
  pageSearch = "",
  expandedStage,
  expandedIndex,
  activeStage,
  activeStageData,
  activeStageTitle,
  setExpandedStage,
  canArchive,
  canCancel,
  canUpdate,
  isViewer = false,
  onArchive,
  onCancel,
  onHold,
  isWorkPackageChecked,
  getWorkflowDates,
  getWorkflowTickColor,
  getDoiBadgeColor,
  getDoiInProgress,
  getTransitionRagStatus,
  onToggleWorkPackage,
  onWorkflowDatesUpdated,
  onSetWorkflowTickColor,
  onSetDoiBadgeColor,
  onYearChange,
  onRunningStatusChange,
  onSetTransitionRag,
  rowKeySeed,
  filters,
  onFilterChange,
}: ProjectsTableProps) {
  const safeProjects = Array.isArray(projects) ? projects : [];

  const filterValues = (key: ProjectFilterKey) =>
    Array.from(
      new Set(
        safeProjects.map((project) =>
          normalizeFilterValue(PROJECT_FILTER_GETTERS[key](project)),
        ),
      ),
    )
      .filter((v) => v !== "")
      .sort((a, b) => a.localeCompare(b));

  const filterHeader = (
    key: ProjectFilterKey,
    label: string,
    className: string,
  ) => (
    <th className={`${className} relative pr-6`}>
      {label}
      <RespSscFilter
        label={label}
        values={filterValues(key)}
        selectedValues={filters[key] ?? null}
        onChange={(values) => onFilterChange(key, values)}
      />
    </th>
  );

  const pageNeedle = pageSearch.trim().toLowerCase();
  const visibleProjects = safeProjects.filter((project) =>
    matchesPageSearch(project, pageNeedle) &&
    (Object.keys(PROJECT_FILTER_GETTERS) as ProjectFilterKey[]).every((key) => {
      const selected = filters[key];
      return (
        !selected ||
        selected.includes(
          normalizeFilterValue(PROJECT_FILTER_GETTERS[key](project)),
        )
      );
    }),
  );

  return (
    <StickyScrollX>
      <table
        className="w-full border-separate border-spacing-0 [&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-20 [&_thead_th]:bg-[#0a7c86] [&_tbody_td]:border-b [&_tbody_td]:border-r [&_tbody_td]:border-border"
        style={{
          fontFamily: "'Roboto', system-ui, -apple-system, sans-serif",
          fontSize: 13.5,
          tableLayout: "auto",
        }}
      >
        <thead>
          <tr className="bg-[#0a7c86] text-white">
            <th className={`${TH_CTR} w-[44px]`}>No.</th>
            {filterHeader("unit", "Unit", `${TH} w-[64px]`)}
            {filterHeader("sscType", "SSC", `${TH} w-[64px]`)}
            {filterHeader("vertical", "Vertical", `${TH} w-[76px]`)}
            {filterHeader("serviceArea", "Service Area", `${TH} w-[160px]`)}
            {filterHeader("jobPosition", "Job Position", `${TH} w-[130px]`)}
            {filterHeader("responsibleSSC", "Resp. SSC", `${TH} w-[110px]`)}
            {filterHeader("responsibleHQ", "Resp. HQ", `${TH} w-[110px]`)}
            {filterHeader("requiredFTE", "FTE", `${TH_CTR} w-[48px]`)}
            {filterHeader("capacityType", "Capacity", `${TH} w-[110px]`)}
            <th className={`${TH_CTR} w-[100px]`}>Planned Start</th>
            <th className={`${TH_CTR} w-[100px]`}>FTE Release</th>
            <th className={`${TH_CTR} w-[115px]`}>Start (per Release)</th>
            <th className={`${TH_CTR} relative w-[90px] pr-6`}>
              <span title="Agreement Date to Hire by HQ (Stakeholder)">
                Agreement Date to Hire
              </span>
              <RespSscFilter
                label="Agreement Date to Hire"
                values={filterValues("agreementDateToHireByHQ")}
                selectedValues={filters.agreementDateToHireByHQ ?? null}
                onChange={(values) =>
                  onFilterChange("agreementDateToHireByHQ", values)
                }
              />
            </th>
            <th className={`${TH_CTR} w-[100px]`}>FTE Joining</th>
            <th className={`${TH}    w-[120px]`}>Candidate Name</th>
            <th className={`${TH_CTR} relative w-[90px] pr-6`}>
              <span title="Hiring Inline with HQ Requirement">
                Hiring Inline w/ HQ
              </span>
              <RespSscFilter
                label="Hiring Inline w/ HQ"
                values={filterValues("hiringInlineWithHQRequirement")}
                selectedValues={filters.hiringInlineWithHQRequirement ?? null}
                onChange={(values) =>
                  onFilterChange("hiringInlineWithHQRequirement", values)
                }
              />
            </th>
            <th className={`${TH_CTR} w-[150px]`}>Running Status</th>
            <th className={`${TH_CTR} w-[140px]`}>Go live Planned date</th>

            {DOI_COLUMNS.map((stage, index) => {
              const open = expandedStage === stage.key;
              const insertBeforeThis = expandedIndex === index;

              return (
                <React.Fragment key={stage.key}>
                  {insertBeforeThis && activeStageData && activeStage && (
                    <>
                      <th
                        key={`th-start-${activeStage.key}`}
                        className="min-w-[100px] border-l-2 border-r border-white/10 px-3 py-3 text-center text-[10px] font-bold uppercase whitespace-nowrap"
                        style={{
                          backgroundColor: DOI_DATE_HEADER_BG,
                          borderLeftColor: "rgba(255,255,255,0.3)",
                        }}
                      >
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="text-white/60 text-[9px] font-medium">
                            {activeStage.label}
                          </span>
                          <span className="text-white">DOI Start</span>
                        </div>
                      </th>
                      <th
                        key={`th-end-${activeStage.key}`}
                        className="min-w-[100px] border-r border-white/10 px-3 py-3 text-center text-[10px] font-bold uppercase whitespace-nowrap"
                        style={{ backgroundColor: DOI_DATE_HEADER_BG }}
                      >
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="text-white/60 text-[9px] font-medium">
                            {activeStage.label}
                          </span>
                          <span className="text-white">DOI End</span>
                        </div>
                      </th>
                      {activeStageData.workPackages.map((wp) => (
                        <th
                          key={`th-wp-${activeStage.key}-${wp.id}`}
                          className="min-w-[160px] border-r border-white/10 px-3 py-3 text-left text-[10px] font-semibold leading-snug"
                          style={{
                            backgroundColor: DOI_WF_HEADER_BG,
                            color: "#0a7c86",
                          }}
                        >
                          {wp.label}
                        </th>
                      ))}
                    </>
                  )}

                  <th className="w-[76px] border-r border-white/10 px-1.5 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.06em]">
                    <div className="flex items-center justify-center gap-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedStage((curr) =>
                            curr === stage.key ? null : stage.key,
                          )
                        }
                        className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/50 bg-white/10 transition hover:bg-white/20"
                      >
                        {open ? (
                          <Minus className="h-2.5 w-2.5" />
                        ) : (
                          <Plus className="h-2.5 w-2.5" />
                        )}
                      </button>
                      <span>{stage.label}</span>
                    </div>
                  </th>
                </React.Fragment>
              );
            })}

            <th className={`${TH_CTR} w-[100px]`}>DOI in Progress</th>
            <th className={`${TH_CTR} w-[90px]`}>Year</th>
            <th className={`${TH_CTR} w-[64px]`}>Status</th>
            <th className={`${TH_CTR} w-[64px]`}>Gantt</th>
            {canCancel && <th className={`${TH_CTR} w-[72px]`}>Cancel</th>}
            {canCancel && <th className={`${TH_CTR} w-[72px]`}>Pause</th>}
            {!isViewer && (
              <th className="w-[54px] border-l border-white/10 px-2.5 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.06em]">
                Arc.
              </th>
            )}
          </tr>
        </thead>

        <tbody>
          {expandedStage && activeStageTitle && activeStageData && (
            <tr className="border-b border-border bg-surface/70">
              <td
                colSpan={LEADING_COLUMN_COUNT + expandedIndex}
                className="px-3 py-1.5 text-[11px] text-muted-foreground"
              />
              <td
                colSpan={activeStageData.workPackages.length + 2}
                className="px-3 py-1.5 text-[11px] font-medium"
                style={{
                  borderLeft: "2px solid #0a7c86",
                  color: "#0a7c86",
                  backgroundColor: "#f0f9fa",
                }}
              >
                Selected view: {activeStageTitle}
              </td>
              <td
                colSpan={
                  DOI_COLUMNS.length -
                  expandedIndex +
                  (canCancel ? 6 : 4) +
                  (isViewer ? 0 : 1)
                }
                className="px-3 py-1.5 text-[11px] text-muted-foreground"
              />
            </tr>
          )}
          {visibleProjects.length === 0 && safeProjects.length > 0 && (
            <tr>
              <td colSpan={100} className="px-4 py-10 text-center text-sm text-muted-foreground">
                No transitions on this page match. Use the search at the top to search all transitions.
              </td>
            </tr>
          )}
          {visibleProjects.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              index={pageStart + safeProjects.indexOf(project)}
              expandedIndex={expandedIndex}
              activeStage={activeStage}
              activeStageData={activeStageData}
              canArchive={canArchive}
              canCancel={canCancel}
              canUpdate={canUpdate}
              isViewer={isViewer}
              onArchive={onArchive}
              onCancel={onCancel}
              onHold={onHold}
              isWorkPackageChecked={isWorkPackageChecked}
              getWorkflowDates={getWorkflowDates}
              getWorkflowTickColor={getWorkflowTickColor}
              getDoiBadgeColor={getDoiBadgeColor}
              getDoiInProgress={getDoiInProgress}
              getTransitionRagStatus={getTransitionRagStatus}
              onToggleWorkPackage={onToggleWorkPackage}
              onWorkflowDatesUpdated={onWorkflowDatesUpdated}
              onSetWorkflowTickColor={onSetWorkflowTickColor}
              onSetDoiBadgeColor={onSetDoiBadgeColor}
              onYearChange={onYearChange}
              onRunningStatusChange={onRunningStatusChange}
              onSetTransitionRag={onSetTransitionRag}
            />
          ))}
        </tbody>
      </table>
    </StickyScrollX>
  );
}