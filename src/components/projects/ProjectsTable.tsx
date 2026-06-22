// components/projects/ProjectTable.tsx

import { useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { ProjectRow } from "@/components/projects/ProjectRow";
import {
  DOI_COLUMNS,
  type DOIColumn,
  type EditableField,
} from "@/components/projects/projects.constants";
import { DOI_STAGES } from "@/data/doiData";
import { DOIStageCountPopup } from "@/components/projects/DOIStageCountPopup";
import type { Project } from "@/data/mock";
import type { getStagePageData } from "@/data/doiStageData";
import type { ApiDOIStage } from "@/services/doiService";

type RagValue = "green" | "amber" | "red" | null;

const TH =
  "border-r border-white/10 px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-left whitespace-nowrap";
const TH_CTR =
  "border-r border-white/10 px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-center whitespace-nowrap";

const DOI_DATE_HEADER_BG = "#0d8f9b";
const DOI_WF_HEADER_BG = "#e6f4f5";

// DOI stage key → human title
const STAGE_TITLE: Record<string, string> = {
  "strategic-planning": "Strategic Planning",
  budget: "Budget",
  "operative-planning": "Operative Planning",
  execution: "Execution",
  monitoring: "Monitoring",
};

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
  isViewer?: boolean;
  onArchive: (projectId: string) => void;
  onCancel: (projectId: string) => void;
  onEdit: (
    projectId: string,
    field: EditableField,
    label: string,
    value: string | number | undefined,
    inputType?: "text" | "date"
  ) => void;
  isWorkPackageChecked: (
    projectId: string,
    stageKey: string,
    wpId: number
  ) => boolean;
  getWorkflowDates: (
    projectId: string,
    stageKey: string,
    wpId: number
  ) => { startDate: string; endDate: string };
  getWorkflowTickColor: (
    projectId: string,
    stageKey: string,
    wpId: number
  ) => RagValue;
  getDoiBadgeColor: (projectId: string, stageKey: string) => RagValue;
  getTransitionRagStatus: (projectId: string) => RagValue;
  onToggleWorkPackage: (
    projectId: string,
    stageKey: string,
    wpId: number
  ) => void;
  onWorkflowDatesUpdated: (
    projectId: string,
    stageKey: string,
    wpId: number,
    start: string,
    end: string
  ) => void;
  onSetWorkflowTickColor: (
    projectId: string,
    stageKey: string,
    wpId: number,
    color: RagValue
  ) => void;
  onSetDoiBadgeColor: (
    projectId: string,
    stageKey: string,
    color: RagValue
  ) => void;
  onSetTransitionRag: (
    projectId: string,
    color: RagValue,
    newStatus: string | null
  ) => void;
  rowKeySeed: number;
  /** Full DOI stages cache — used to compute per-stage status counts */
  doiStagesCache: Record<number, ApiDOIStage[]>;
}

interface PopupState {
  stageKey: string;
  anchorRect: DOMRect;
}

/**
 * Compute status counts for a given DOI stage across all visible projects.
 * Uses the getDoiBadgeColor function which reads from the cache.
 *
 * For workflow-level views (expanded stage), counts are based on
 * workflow tick colors across all projects × all workflows in that stage.
 */
function computeStageCounts(
  projects: Project[],
  stageKey: string,
  doiStagesCache: Record<number, ApiDOIStage[]>
): {
  green: number;
  amber: number;
  red: number;
  notStarted: number;
  total: number;
} {
  let green = 0,
    amber = 0,
    red = 0,
    notStarted = 0;

  for (const project of projects) {
    const apiId = Number(project.id);
    const stages = doiStagesCache[apiId];
    const stage = stages?.find((s) => s.stage_key === stageKey);

    if (!stage) {
      notStarted++;
      continue;
    }

    // Use badge_color as the per-stage status indicator
    const badgeColor = stage.badge_color as RagValue;

    if (badgeColor === "green") green++;
    else if (badgeColor === "amber") amber++;
    else if (badgeColor === "red") red++;
    else notStarted++;
  }

  return { green, amber, red, notStarted, total: projects.length };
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
  isViewer = false,
  onArchive,
  onCancel,
  onEdit,
  isWorkPackageChecked,
  getWorkflowDates,
  getWorkflowTickColor,
  getDoiBadgeColor,
  getTransitionRagStatus,
  onToggleWorkPackage,
  onWorkflowDatesUpdated,
  onSetWorkflowTickColor,
  onSetDoiBadgeColor,
  onSetTransitionRag,
  rowKeySeed,
  doiStagesCache,
}: ProjectsTableProps) {
  const [popup, setPopup] = useState<PopupState | null>(null);
  const countBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const handleCountClick = (stageKey: string) => {
    // Toggle — clicking same stage closes it
    if (popup?.stageKey === stageKey) {
      setPopup(null);
      return;
    }
    const btn = countBtnRefs.current[stageKey];
    if (!btn) return;
    setPopup({ stageKey, anchorRect: btn.getBoundingClientRect() });
  };

  // Compute counts for the currently open popup
  const popupCounts = popup
    ? computeStageCounts(projects, popup.stageKey, doiStagesCache)
    : null;

  return (
    <div className="overflow-x-auto">
      {/* Count popup */}
      {popup && popupCounts && (
        <DOIStageCountPopup
          stageLabel={
            DOI_COLUMNS.find((c) => c.key === popup.stageKey)?.label ?? "DOI"
          }
          stageTitle={STAGE_TITLE[popup.stageKey] ?? popup.stageKey}
          counts={popupCounts}
          anchorRect={popup.anchorRect}
          onClose={() => setPopup(null)}
        />
      )}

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
            <th className={`${TH}    w-[76px]`}>Vertical</th>
            <th className={`${TH}    w-[160px]`}>Service Area</th>
            <th className={`${TH}    w-[130px]`}>Job Position</th>
            <th className={`${TH}    w-[110px]`}>Resp. SSC</th>
            <th className={`${TH}    w-[110px]`}>Resp. HQ</th>
            <th className={`${TH_CTR} w-[48px]`}>FTE</th>
            <th className={`${TH}    w-[110px]`}>Capacity</th>
            <th className={`${TH_CTR} w-[100px]`}>Planned Start Date</th>

            {DOI_COLUMNS.map((stage, index) => {
              const open = expandedStage === stage.key;
              const insertBeforeThis = expandedIndex === index;

              return (
                <>
                  {/* Expanded DOI columns — inserted before the active stage badge */}
                  {insertBeforeThis && activeStageData && activeStage && (
                    <>
                      {/* Count button + popup trigger — sits in the expanded header */}
                      <th
                        key={`th-count-${activeStage.key}`}
                        className="border-l-2 border-white/30 border-r border-white/10 px-2 py-2 text-center align-middle"
                        style={{
                          backgroundColor: DOI_DATE_HEADER_BG,
                          minWidth: 52,
                        }}
                      >
                        <button
                          ref={(el) => {
                            countBtnRefs.current[activeStage.key] = el;
                          }}
                          type="button"
                          onClick={() => handleCountClick(activeStage.key)}
                          title={`Show status counts for ${activeStage.label}`}
                          className={`
                            inline-flex items-center justify-center rounded-full
                            h-6 w-6 text-[10px] font-bold transition-all duration-150
                            ${
                              popup?.stageKey === activeStage.key
                                ? "bg-white text-[#0a7c86] shadow-md scale-110"
                                : "bg-white/20 text-white font-bold hover:bg-white/40"
                            }
                          `}
                        >
                          Count
                        </button>
                      </th>

                      <th
                        key={`th-start-${activeStage.key}`}
                        className="min-w-[100px] border-r border-white/10 px-3 py-3 text-center text-[10px] font-bold uppercase whitespace-nowrap"
                        style={{ backgroundColor: DOI_DATE_HEADER_BG }}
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

                  {/* DOI badge column header with expand toggle */}
                  <th
                    key={stage.key}
                    className="w-[76px] border-r border-white/10 px-1.5 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.06em]"
                  >
                    <div className="flex items-center justify-center gap-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedStage((curr) =>
                            curr === stage.key ? null : stage.key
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
                </>
              );
            })}

            <th className={`${TH_CTR} w-[64px]`}>Status</th>
            <th className={`${TH_CTR} w-[64px]`}>Gantt</th>
            {canCancel && <th className={`${TH_CTR} w-[72px]`}>Cancel</th>}
            <th className="w-[54px] border-l border-white/10 px-2.5 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.06em]">
              Arc.
            </th>
          </tr>

          {/* Sub-header showing selected view name */}
          {expandedStage && activeStageTitle && activeStageData && (
            <tr className="border-b border-border bg-surface/70">
              <td
                colSpan={11 + expandedIndex}
                className="px-3 py-1.5 text-[11px] text-muted-foreground"
              />
              <td
                colSpan={activeStageData.workPackages.length + 3} // +3 for count btn + start + end cols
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
                  DOI_COLUMNS.length - expandedIndex + (canCancel ? 4 : 3)
                }
                className="px-3 py-1.5 text-[11px] text-muted-foreground"
              />
            </tr>
          )}
        </thead>

        <tbody>
          {projects.map((project, index) => (
            <ProjectRow
              key={`${project.id}-${rowKeySeed}`}
              project={project}
              index={index}
              expandedIndex={expandedIndex}
              activeStage={activeStage}
              activeStageData={activeStageData}
              canArchive={canArchive}
              canCancel={canCancel}
              isViewer={isViewer}
              onArchive={onArchive}
              onCancel={onCancel}
              onEdit={onEdit}
              isWorkPackageChecked={isWorkPackageChecked}
              getWorkflowDates={getWorkflowDates}
              getWorkflowTickColor={getWorkflowTickColor}
              getDoiBadgeColor={getDoiBadgeColor}
              getTransitionRagStatus={getTransitionRagStatus}
              onToggleWorkPackage={onToggleWorkPackage}
              onWorkflowDatesUpdated={onWorkflowDatesUpdated}
              onSetWorkflowTickColor={onSetWorkflowTickColor}
              onSetDoiBadgeColor={onSetDoiBadgeColor}
              onSetTransitionRag={onSetTransitionRag}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
