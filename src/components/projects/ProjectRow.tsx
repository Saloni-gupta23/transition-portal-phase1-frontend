import { Link } from "@tanstack/react-router";
import { Archive } from "lucide-react";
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

function formatDate(value?: string | number) {
  if (value === undefined || value === null || value === "") return "—";
  const str = String(value);
  return str.includes("T") ? str.split("T")[0] : str;
}

interface WorkflowCellProps {
  projectId: string;
  stageKey: string;
  wpId: number;
  checked: boolean;
  startDate: string;
  endDate: string;
  onToggle: () => void;
  onDatesUpdated: (wpId: number, start: string, end: string) => void;
}

function WorkflowCell({ checked, startDate, endDate }: WorkflowCellProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div className="flex items-center justify-center gap-1.5 text-[11px] text-foreground text-center">
        <span className="font-medium">{formatDate(startDate)}</span>
        <span className="text-muted-foreground">→</span>
        <span className="font-medium">{formatDate(endDate)}</span>
      </div>
      <div className="flex items-center justify-center">
        <div className="text-xl font-semibold text-black leading-none">
          {checked ? "X" : ""}
        </div>
      </div>
    </div>
  );
}

interface ProjectRowProps {
  project: Project;
  index: number;
  expandedIndex: number;
  activeStage: DOIColumn | null;
  activeStageData: ReturnType<typeof getStagePageData>;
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
}

export function ProjectRow({
  project,
  index,
  expandedIndex,
  activeStage,
  activeStageData,
  canArchive,
  onArchive,
  onEdit,
  isWorkPackageChecked,
  getWorkflowDates,
  onToggleWorkPackage,
  onWorkflowDatesUpdated,
}: ProjectRowProps) {
  return (
    <tr className="border-b border-border bg-card align-top transition-colors hover:bg-muted/20">
      <td className="border-r border-border px-3 py-4 text-sm font-medium">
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
        value={formatDate(project.plannedStart)}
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
        value={formatDate((project as any).plannedEnd)}
        onEdit={() =>
          onEdit(
            project.id,
            "hypercareEnd",
            "Planned End Date",
            (project as any).plannedEnd,
            "date"
          )
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground"
      />

      {DOI_COLUMNS.map((stage, indexInLoop) => {
        const stageNumber =
          DOI_STAGES.find((s) => s.key === stage.key)?.stage ?? 0;
        const active = project.currentDOI === stageNumber;
        const done = project.currentDOI > stageNumber;
        const insertBeforeThis = expandedIndex === indexInLoop;

        return [
          ...(insertBeforeThis && activeStage && activeStageData
            ? [
                <td
                  key={`expanded-flag-${project.id}-${activeStage.key}`}
                  className="min-w-[110px] border-l-2 border-r border-border bg-[#08b444] px-4 py-3 text-xl font-semibold text-black text-center"
                >
                  X
                </td>,
                <td
                  key={`expanded-start-${project.id}-${activeStage.key}`}
                  className="min-w-[130px] border-r border-border bg-[#08b444] px-4 py-3 text-sm text-black"
                >
                  {formatDate((project as any).plannedStart)}
                </td>,
                <td
                  key={`expanded-end-${project.id}-${activeStage.key}`}
                  className="min-w-[130px] border-r border-border bg-[#08b444] px-4 py-3 text-sm text-black"
                >
                  {formatDate((project as any).plannedEnd)}
                </td>,
                ...activeStageData.workPackages.map((wp) => {
                  const checked = isWorkPackageChecked(
                    project.id,
                    activeStage.key,
                    wp.id
                  );
                  const dates = getWorkflowDates(
                    project.id,
                    activeStage.key,
                    wp.id
                  );
                  return (
                    <td
                      key={`${project.id}-${activeStage.key}-${wp.id}`}
                      className="min-w-[300px] border-r border-border px-4 py-3 align-middle"
                    >
                      <WorkflowCell
                        projectId={project.id}
                        stageKey={activeStage.key}
                        wpId={wp.id}
                        checked={checked}
                        startDate={dates.startDate}
                        endDate={dates.endDate}
                        onToggle={() =>
                          onToggleWorkPackage(
                            project.id,
                            activeStage.key,
                            wp.id
                          )
                        }
                        onDatesUpdated={(id, s, e) =>
                          onWorkflowDatesUpdated(
                            project.id,
                            activeStage.key,
                            id,
                            s,
                            e
                          )
                        }
                      />
                    </td>
                  );
                }),
              ]
            : []),
          <td
            key={`doi-${project.id}-${stage.key}`}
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
          </td>,
        ];
      })}

      <td className="border-r border-border px-3 py-4 text-center text-sm">
        <StatusDot status={project.overallStatus} />
      </td>

      <td className="border-l border-border px-3 py-4 text-center">
        {canArchive ? (
          <button
            type="button"
            onClick={() => onArchive(project.id)}
            className="inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-rag-amber/10 hover:text-rag-amber transition-colors"
            title="Archive transition"
          >
            <Archive className="h-4 w-4" />
          </button>
        ) : (
          <span className="text-muted-foreground/30">—</span>
        )}
      </td>
    </tr>
  );
}
