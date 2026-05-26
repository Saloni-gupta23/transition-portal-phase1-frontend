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

// Workflow cell: just X if complete, completely empty if not
function WorkflowCell({ checked }: { checked: boolean }) {
  if (!checked) return null;
  return (
    <div className="flex items-center justify-center text-lg font-semibold text-black">
      X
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
    <tr className="border-b border-border bg-card align-middle transition-colors hover:bg-muted/20">
      {/* S.No */}
      <td className="border-r border-border px-2 py-2 text-xs font-medium">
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
        className="border-r border-border px-2 py-2 text-xs text-foreground"
      />
      <EditableCell
        value={project.vertical}
        onEdit={() =>
          onEdit(project.id, "vertical", "Vertical", project.vertical)
        }
        className="border-r border-border px-2 py-2 text-xs text-foreground break-words"
      />
      <EditableCell
        value={project.serviceArea}
        onEdit={() =>
          onEdit(project.id, "serviceArea", "Service Area", project.serviceArea)
        }
        className="border-r border-border px-2 py-2 text-xs text-foreground break-words"
      />
      <EditableCell
        value={project.jobPosition}
        onEdit={() =>
          onEdit(project.id, "jobPosition", "Job position", project.jobPosition)
        }
        className="border-r border-border px-2 py-2 text-xs text-foreground break-words"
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
        className="border-r border-border px-2 py-2 text-xs text-foreground break-words"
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
        className="border-r border-border px-2 py-2 text-xs text-foreground break-words"
      />
      <EditableCell
        value={project.requiredFTE}
        onEdit={() =>
          onEdit(project.id, "requiredFTE", "Required FTE", project.requiredFTE)
        }
        className="border-r border-border px-2 py-2 text-xs text-foreground"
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
        className="border-r border-border px-2 py-2 text-xs text-foreground break-words"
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
        className="border-r border-border px-2 py-2 text-xs text-foreground"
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
        className="border-r border-border px-2 py-2 text-xs text-foreground"
      />

      {/* Status dot */}
      <td className="border-r border-border px-2 py-2 text-center">
        <StatusDot status={project.overallStatus} />
      </td>

      {/* DOI columns */}
      {DOI_COLUMNS.map((stage, indexInLoop) => {
        const stageNumber =
          DOI_STAGES.find((s) => s.key === stage.key)?.stage ?? 0;
        const active = project.currentDOI === stageNumber;
        const done = project.currentDOI > stageNumber;
        const insertBeforeThis = expandedIndex === indexInLoop;

        return [
          ...(insertBeforeThis && activeStage && activeStageData
            ? [
                // Stage-level X cell
                <td
                  key={`expanded-flag-${project.id}-${activeStage.key}`}
                  className="min-w-[100px] border-l-2 border-r border-border bg-[#08b444] px-3 py-2 text-center text-lg font-semibold text-black"
                >
                  {activeStageData.workPackages.some((wp) =>
                    isWorkPackageChecked(project.id, activeStage.key, wp.id)
                  )
                    ? "X"
                    : ""}
                </td>,
                // Stage start date
                <td
                  key={`expanded-start-${project.id}-${activeStage.key}`}
                  className="min-w-[110px] border-r border-border bg-[#08b444] px-3 py-2 text-xs text-black"
                >
                  {formatDate((project as any).plannedStart)}
                </td>,
                // Stage end date
                <td
                  key={`expanded-end-${project.id}-${activeStage.key}`}
                  className="min-w-[110px] border-r border-border bg-[#08b444] px-3 py-2 text-xs text-black"
                >
                  {formatDate((project as any).plannedEnd)}
                </td>,
                // Per-workflow cells — X or completely blank
                ...activeStageData.workPackages.map((wp) => {
                  const checked = isWorkPackageChecked(
                    project.id,
                    activeStage.key,
                    wp.id
                  );
                  return (
                    <td
                      key={`${project.id}-${activeStage.key}-${wp.id}`}
                      className="min-w-[240px] border-r border-border px-3 py-2 text-center align-middle"
                    >
                      <WorkflowCell checked={checked} />
                    </td>
                  );
                }),
              ]
            : []),

          // DOI stage badge
          <td
            key={`doi-${project.id}-${stage.key}`}
            className="border-r border-border px-2 py-2 text-center"
          >
            <span
              className={[
                "inline-flex min-w-[60px] items-center justify-center rounded-full border px-2 py-0.5 text-[11px] font-semibold",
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

      {/* Archive */}
      <td className="border-l border-border px-2 py-2 text-center">
        {canArchive ? (
          <button
            type="button"
            onClick={() => onArchive(project.id)}
            className="inline-flex items-center justify-center rounded-md p-1 text-muted-foreground hover:bg-rag-amber/10 hover:text-rag-amber transition-colors"
            title="Archive transition"
          >
            <Archive className="h-3.5 w-3.5" />
          </button>
        ) : (
          <span className="text-muted-foreground/30">—</span>
        )}
      </td>
    </tr>
  );
}
