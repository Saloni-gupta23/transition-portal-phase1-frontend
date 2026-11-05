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

type RagValue = "green" | "amber" | "red" | null;

const TH =
  "border-r border-white/10 px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-left whitespace-nowrap";
const TH_CTR =
  "border-r border-white/10 px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-center whitespace-nowrap";

// No. | Unit | SSC | Vertical | Service Area | Job Position | Resp. SSC | Resp. HQ |
// FTE | Capacity | Planned Start | FTE Release | Start (per Release) |
// Agreement Date to Hire | FTE Joining | Candidate Name | Hiring Inline w/ HQ |
// Go live Planned date
const LEADING_COLUMN_COUNT = 18;

const DOI_DATE_HEADER_BG = "#0d8f9b";
const DOI_WF_HEADER_BG = "#e6f4f5";

interface ProjectsTableProps {
  projects: Project[];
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
  onSetTransitionRag: (projectId: string, color: RagValue) => void;
  rowKeySeed: number;
}

export function ProjectsTable({
  projects,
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
  onSetTransitionRag,
  rowKeySeed,
}: ProjectsTableProps) {
  return (
    <StickyScrollX>
      <table
        className="w-full border-collapse"
        style={{
          fontFamily: "'Roboto', system-ui, -apple-system, sans-serif",
          fontSize: 13.5,
          tableLayout: "auto",
        }}
      >
        <thead>
          <tr className="bg-[#0a7c86] text-white">
            <th className={`${TH_CTR} w-[44px]`}>No.</th>
            <th className={`${TH}    w-[64px]`}>Unit</th>
            <th className={`${TH}    w-[64px]`}>SSC</th>
            <th className={`${TH}    w-[76px]`}>Vertical</th>
            <th className={`${TH}    w-[160px]`}>Service Area</th>
            <th className={`${TH}    w-[130px]`}>Job Position</th>
            <th className={`${TH}    w-[110px]`}>Resp. SSC</th>
            <th className={`${TH}    w-[110px]`}>Resp. HQ</th>
            <th className={`${TH_CTR} w-[48px]`}>FTE</th>
            <th className={`${TH}    w-[110px]`}>Capacity</th>
            <th className={`${TH_CTR} w-[100px]`}>Planned Start</th>
            <th className={`${TH_CTR} w-[100px]`}>FTE Release</th>
            <th className={`${TH_CTR} w-[115px]`}>Start (per Release)</th>
            <th className={`${TH_CTR} w-[90px]`}>
              <span title="Agreement Date to Hire by HQ (Stakeholder)">
                Agreement Date to Hire
              </span>
            </th>
            <th className={`${TH_CTR} w-[100px]`}>FTE Joining</th>
            <th className={`${TH}    w-[120px]`}>Candidate Name</th>
            <th className={`${TH_CTR} w-[90px]`}>
              <span title="Hiring Inline with HQ Requirement">
                Hiring Inline w/ HQ
              </span>
            </th>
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

          {expandedStage && activeStageTitle && activeStageData && (
            <tr className="border-b border-border bg-surface/70">
              <td
                // The fixed leading columns (No. … Go live Planned date), plus
                // the DOI badge columns that sit before the expanded group.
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
        </thead>

        <tbody>
          {projects.map((project, index) => (
            <ProjectRow
              // Keyed on the project alone. It used to include `rowKeySeed`
              // (= doiRefresh), so every tick toggle changed the key of every
              // row and remounted the whole table, dropping focus and any open
              // popup. React re-renders on prop change without help.
              key={project.id}
              project={project}
              index={index}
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
              onSetTransitionRag={onSetTransitionRag}
            />
          ))}
        </tbody>
      </table>
    </StickyScrollX>
  );
}
