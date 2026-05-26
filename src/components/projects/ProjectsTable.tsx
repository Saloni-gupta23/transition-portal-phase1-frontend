import { Minus, Plus } from "lucide-react";
import { ProjectRow } from "@/components/projects/ProjectRow";
import {
  DOI_COLUMNS,
  type DOIColumn,
  type EditableField,
} from "@/components/projects/projects.constants";
import type { Project } from "@/data/mock";
import type { getStagePageData } from "@/data/doiStageData";
interface ProjectsTableProps {
  projects: Project[];
  expandedStage: string | null;
  expandedIndex: number;
  activeStage: DOIColumn | null;
  activeStageData: ReturnType<typeof getStagePageData>;
  activeStageTitle: string | null;
  setExpandedStage: React.Dispatch<React.SetStateAction<string | null>>;
  canArchive: boolean;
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
      <table className="min-w-[3000px] w-full border-collapse">
        <thead>
          <tr className="bg-[#0a7c86] text-white">
            <th className="w-[60px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              S. No
            </th>
            <th className="w-[90px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              Unit
            </th>
            <th className="w-[95px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              Vertical
            </th>
            <th className="w-[140px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              Service Area
            </th>
            <th className="w-[130px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              Job position
            </th>
            <th className="w-[130px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              Responsible SSC
            </th>
            <th className="w-[130px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              Responsible HQ
            </th>
            <th className="w-[90px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              Required FTE
            </th>
            <th className="w-[150px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              New capacity / relocation from HQ
            </th>
            <th className="w-[110px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              Planned Start
            </th>
            <th className="w-[110px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              Planned End
            </th>
            {/* DOI columns */}
            {DOI_COLUMNS.map((stage, index) => {
              const open = expandedStage === stage.key;
              const insertBeforeThis = expandedIndex === index;
              return (
                <>
                  {insertBeforeThis && activeStageData && activeStage && (
                    <>
                      <th className="min-w-[110px] border-l-2 border-white/20 border-r border-white/10 bg-[#08b444] px-4 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em] text-black">
                        {activeStage.label}
                      </th>
                      <th className="min-w-[130px] border-r border-white/10 bg-[#08b444] px-4 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em] text-black">
                        Start date
                      </th>
                      <th className="min-w-[130px] border-r border-white/10 bg-[#08b444] px-4 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em] text-black">
                        End date
                      </th>
                      {activeStageData.workPackages.map((wp) => (
                        <th
                          key={`header-${activeStage.key}-${wp.id}`}
                          className="min-w-[280px] border-r border-slate-400 bg-[#d9e4f8] px-5 py-4 text-left text-[12px] font-bold leading-relaxed text-black"
                        >
                          {wp.label}
                        </th>
                      ))}
                    </>
                  )}
                  <th
                    key={stage.key}
                    className="w-[96px] border-r border-white/10 px-3 py-4 text-center text-[12px] font-bold uppercase tracking-[0.08em]"
                  >
                    <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedStage((curr) =>
                            curr === stage.key ? null : stage.key
                          )
                        }
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/50 bg-white/10 transition hover:bg-white/20"
                      >
                        {open ? (
                          <Minus className="h-4 w-4" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                      </button>
                      <span>{stage.label}</span>
                    </div>
                  </th>
                </>
              );
            })}
            {/* STATUS moved here — between DOI-5 and Archive */}
            <th className="w-[110px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
              Status
            </th>
            <th className="w-[90px] border-l border-white/10 px-3 py-4 text-center text-[12px] font-bold uppercase tracking-[0.08em]">
              Archive
            </th>
          </tr>
          {expandedStage && activeStageTitle && activeStageData && (
            <tr className="border-b border-border bg-surface/70">
              <td
                colSpan={11 + expandedIndex}
                className="px-4 py-3 text-sm text-muted-foreground"
              />
              <td
                colSpan={activeStageData.workPackages.length + 3}
                className="border-l-2 border-border px-4 py-3 text-sm font-medium text-foreground"
              >
                Selected view: {activeStageTitle}
              </td>
              <td
                colSpan={DOI_COLUMNS.length - expandedIndex + 2}
                className="px-4 py-3 text-sm text-muted-foreground"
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
