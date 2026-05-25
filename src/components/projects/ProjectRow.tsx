import { Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { DOI_STAGES } from "@/data/doiData";
import { EditableCell } from "@/components/projects/EditableCell";
import { StatusDot } from "@/components/projects/StatusDot";
import type { Project } from "@/data/mock";
import type { getStagePageData } from "@/data/doiStageData";
import type {
  DOIColumn,
  EditableField,
} from "@/components/projects/projects.constants";
import { DOI_COLUMNS } from "@/components/projects/projects.constants";

interface ProjectRowProps {
  project: Project;
  index: number;
  expandedIndex: number;
  activeStage: DOIColumn | null;
  activeStageData: ReturnType<typeof getStagePageData>;
  canDelete: boolean;
  onDelete: (projectId: string) => void;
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
  onToggleWorkPackage: (
    projectId: string,
    stageKey: string,
    wpId: number
  ) => void;
}

export function ProjectRow({
  project,
  index,
  expandedIndex,
  activeStage,
  activeStageData,
  canDelete,
  onDelete,
  onEdit,
  isWorkPackageChecked,
  onToggleWorkPackage,
}: ProjectRowProps) {
  return (
    <tr className="border-b border-border bg-card align-top transition-colors hover:bg-muted/20">
      <td className="border-r border-border px-3 py-4 text-sm font-medium text-foreground">
        <Link
          to="/projects/$id"
          params={{ id: project.id }}
          className="font-bold text-[#0000FF] hover:text-[#2B547E] hover:underline"
        >
          {index + 1}
        </Link>
      </td>
      <EditableCell
        value={project.unit}
        onEdit={() => onEdit(project.id, "unit", "Unit", project.unit)}
        className="border-r border-border px-3 py-4 text-sm text-foreground"
      />
      <EditableCell
        value={project.vertical}
        onEdit={() =>
          onEdit(project.id, "vertical", "Vertical", project.vertical)
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.serviceArea}
        onEdit={() =>
          onEdit(project.id, "serviceArea", "Service Area", project.serviceArea)
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.jobPosition}
        onEdit={() =>
          onEdit(project.id, "jobPosition", "Job position", project.jobPosition)
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.responsibleSSC}
        onEdit={() =>
          onEdit(
            project.id,
            "responsibleSSC",
            "Responsible SSC",
            project.responsibleSSC
          )
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.responsibleHQ}
        onEdit={() =>
          onEdit(
            project.id,
            "responsibleHQ",
            "Responsible HQ",
            project.responsibleHQ
          )
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.requiredFTE}
        onEdit={() =>
          onEdit(project.id, "requiredFTE", "Required FTE", project.requiredFTE)
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground"
      />
      <EditableCell
        value={project.capacityType}
        onEdit={() =>
          onEdit(
            project.id,
            "capacityType",
            "New capacity / relocation from HQ",
            project.capacityType
          )
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.plannedStart}
        onEdit={() =>
          onEdit(
            project.id,
            "plannedStart",
            "Planned Start at SSC",
            project.plannedStart,
            "date"
          )
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground"
      />
      <EditableCell
        value={project.hypercareEnd || project.cutoverDate}
        onEdit={() =>
          onEdit(
            project.id,
            "hypercareEnd",
            "End date of SSC",
            project.hypercareEnd || project.cutoverDate,
            "date"
          )
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground"
      />
      <td className="border-r border-border px-3 py-4 text-center text-sm">
        <StatusDot status={project.overallStatus} />
      </td>

      {/* DOI columns */}
      {DOI_COLUMNS.map((stage, indexInLoop) => {
        const stageNumber =
          DOI_STAGES.find((s) => s.key === stage.key)?.stage ?? 0;
        const active = project.currentDOI === stageNumber;
        const done = project.currentDOI > stageNumber;
        const insertBeforeThis = expandedIndex === indexInLoop;
        return (
          <>
            {insertBeforeThis && activeStage && activeStageData && (
              <>
                <td className="min-w-[110px] border-l-2 border-r border-border bg-[#08b444] px-4 py-5 text-xl font-semibold text-black">
                  X
                </td>
                <td className="min-w-[130px] border-r border-border bg-[#08b444] px-4 py-5 text-sm text-black">
                  {project.plannedStart}
                </td>
                <td className="min-w-[130px] border-r border-border bg-[#08b444] px-4 py-5 text-sm text-black">
                  {project.hypercareEnd || project.cutoverDate}
                </td>
                {activeStageData.workPackages.map((wp) => {
                  const checked = isWorkPackageChecked(
                    project.id,
                    activeStage.key,
                    wp.id
                  );
                  return (
                    <td
                      key={`${project.id}-${activeStage.key}-${wp.id}`}
                      className="min-w-[280px] border-r border-border px-5 py-5 text-black"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 text-center text-xl font-semibold">
                          {checked ? "x" : ""}
                        </div>
                        <label className="inline-flex shrink-0 items-center justify-end gap-2 text-xs font-medium text-muted-foreground">
                          <span>Done</span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              onToggleWorkPackage(
                                project.id,
                                activeStage.key,
                                wp.id
                              )
                            }
                            className="h-4 w-4 rounded border-border"
                          />
                        </label>
                      </div>
                    </td>
                  );
                })}
              </>
            )}
            <td
              key={stage.key}
              className="border-r border-border px-3 py-4 text-center"
            >
              <span
                className={[
                  "inline-flex min-w-[72px] items-center justify-center rounded-full border px-3 py-1 text-xs font-semibold",
                  active
                    ? "border-brand/30 bg-brand-soft text-brand-deep"
                    : done
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-border bg-muted text-muted-foreground",
                ].join(" ")}
              >
                {done ? "Done" : active ? "Current" : "Open"}
              </span>
            </td>
          </>
        );
      })}

      {/* Delete column — only shown/enabled for TRANSITION_OWNER */}
      <td className="border-l border-border px-3 py-4 text-center">
        {canDelete ? (
          <button
            type="button"
            onClick={() => onDelete(project.id)}
            className="inline-flex items-center justify-center rounded-md p-1.5 text-rag-red hover:bg-rag-red/10 transition-colors"
            aria-label="Delete transition"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ) : (
          <span className="text-muted-foreground/30">—</span>
        )}
      </td>
    </tr>
  );
}
