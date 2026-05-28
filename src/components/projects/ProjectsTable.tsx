// components/projects/ProjectTable.tsx
import { Minus, Plus } from "lucide-react";
import { ProjectRow } from "@/components/projects/ProjectRow";
import {
  DOI_COLUMNS,
  type DOIColumn,
  type EditableField,
} from "@/components/projects/projects.constants";
import type { Project } from "@/data/mock";
import type { getStagePageData } from "@/data/doiStageData";

const TH =
  "border-r border-white/10 px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-left whitespace-nowrap";
const TH_CTR =
  "border-r border-white/10 px-3 py-3 text-[10px] font-bold uppercase tracking-[0.06em] text-center whitespace-nowrap";

// Toned-down teal header for expanded columns
const EXPANDED_HEADER_BG = "#2a8a94";

interface ProjectsTableProps {
  projects: Project[];
  expandedStage: string | null;
  expandedIndex: number;
  activeStage: DOIColumn | null;
  activeStageData: ReturnType<typeof getStagePageData>;
  activeStageTitle: string | null;
  setExpandedStage: React.Dispatch<React.SetStateAction<string | null>>;
  canArchive: boolean;
  isViewer: boolean;
  onArchive: (projectId: string) => void;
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
  isViewer,
  onArchive,
  onEdit,
  isWorkPackageChecked,
  getWorkflowDates,
  onToggleWorkPackage,
  onWorkflowDatesUpdated,
  rowKeySeed,
}: ProjectsTableProps) {
  return (
    <div className="overflow-x-auto">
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
            <th className={`${TH_CTR} w-[84px]`}>P. Start</th>
            <th className={`${TH_CTR} w-[84px]`}>P. End</th>

            {/* DOI columns */}
            {DOI_COLUMNS.map((stage, index) => {
              const open = expandedStage === stage.key;
              const insertBeforeThis = expandedIndex === index;
              return (
                <>
                  {/* Expanded section headers — Start, End, then per-workflow */}
                  {insertBeforeThis && activeStageData && activeStage && (
                    <>
                      <th
                        className="min-w-[90px] border-l-2 border-r px-2.5 py-2.5 text-center text-[10px] font-bold uppercase"
                        style={{
                          backgroundColor: EXPANDED_HEADER_BG,
                          borderColor: "rgba(255,255,255,0.15)",
                        }}
                      >
                        Start
                      </th>
                      <th
                        className="min-w-[90px] border-r px-2.5 py-2.5 text-center text-[10px] font-bold uppercase"
                        style={{
                          backgroundColor: EXPANDED_HEADER_BG,
                          borderColor: "rgba(255,255,255,0.15)",
                        }}
                      >
                        End
                      </th>
                      {activeStageData.workPackages.map((wp) => (
                        <th
                          key={`header-${activeStage.key}-${wp.id}`}
                          className="min-w-[200px] border-r px-3 py-2.5 text-left text-[10px] font-bold leading-snug"
                          style={{
                            backgroundColor: "#1e6b74",
                            borderColor: "rgba(255,255,255,0.12)",
                            color: "rgba(255,255,255,0.9)",
                          }}
                        >
                          {wp.label}
                        </th>
                      ))}
                    </>
                  )}

                  {/* DOI badge column toggle */}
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

            {canArchive && (
              <th className="w-[54px] border-l border-white/10 px-2.5 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.06em]">
                Arc.
              </th>
            )}
          </tr>

          {expandedStage && activeStageTitle && activeStageData && (
            <tr className="border-b border-border bg-surface/70">
              <td
                colSpan={11 + expandedIndex}
                className="px-3 py-1.5 text-[11px] text-muted-foreground"
              />
              <td
                colSpan={activeStageData.workPackages.length + 2}
                className="border-l-2 border-border px-3 py-1.5 text-[11px] font-medium text-foreground"
              >
                Selected view: {activeStageTitle}
              </td>
              <td
                colSpan={DOI_COLUMNS.length - expandedIndex + 3}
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
              isViewer={isViewer}
              onArchive={onArchive}
              onEdit={onEdit}
              isWorkPackageChecked={isWorkPackageChecked}
              getWorkflowDates={getWorkflowDates}
              onToggleWorkPackage={onToggleWorkPackage}
              onWorkflowDatesUpdated={onWorkflowDatesUpdated}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
