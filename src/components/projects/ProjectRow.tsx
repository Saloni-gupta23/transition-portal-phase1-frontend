// components/projects/ProjectRow.tsx

import { Link } from "@tanstack/react-router";
import { Archive, BarChart2 } from "lucide-react";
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

const TD =
  "border-r border-border px-3 py-3.5 text-[13px] text-foreground align-middle";
const TD_CTR =
  "border-r border-border px-3 py-3.5 text-[13px] text-foreground align-middle text-center";

function formatDate(value?: string | number) {
  if (value === undefined || value === null || value === "") return "—";
  const str = String(value);
  const raw = str.includes("T") ? str.split("T")[0] : str;
  const parts = raw.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0].slice(2)}`;
  return raw;
}

function WorkflowCell({ checked }: { checked: boolean }) {
  if (!checked) return null;
  return (
    <div className="flex items-center justify-center font-semibold text-black">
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
      {/* No. */}
      <td className={`${TD_CTR} font-medium text-muted-foreground`}>
        {index + 1}
      </td>

      {/* Text columns */}
      <EditableCell
        value={project.unit}
        onEdit={() => onEdit(project.id, "unit", "Unit", project.unit)}
        className={TD}
      />
      <EditableCell
        value={project.vertical}
        onEdit={() =>
          onEdit(project.id, "vertical", "Vertical", project.vertical)
        }
        className={TD}
      />
      <EditableCell
        value={project.serviceArea}
        onEdit={() =>
          onEdit(project.id, "serviceArea", "Service Area", project.serviceArea)
        }
        className={TD}
      />
      <EditableCell
        value={project.jobPosition}
        onEdit={() =>
          onEdit(project.id, "jobPosition", "Job Position", project.jobPosition)
        }
        className={TD}
      />
      <EditableCell
        value={project.responsibleSSC}
        onEdit={() =>
          onEdit(
            project.id,
            "responsibleSSC",
            "Resp. SSC",
            project.responsibleSSC
          )
        }
        className={TD}
      />
      <EditableCell
        value={project.responsibleHQ}
        onEdit={() =>
          onEdit(project.id, "responsibleHQ", "Resp. HQ", project.responsibleHQ)
        }
        className={TD}
      />

      {/* FTE — centered */}
      <EditableCell
        value={project.requiredFTE}
        onEdit={() =>
          onEdit(project.id, "requiredFTE", "Required FTE", project.requiredFTE)
        }
        className={TD_CTR}
      />

      <EditableCell
        value={project.capacityType}
        onEdit={() =>
          onEdit(
            project.id,
            "capacityType",
            "Capacity Type",
            project.capacityType
          )
        }
        className={TD}
      />

      {/* Dates — compact centered */}
      <EditableCell
        value={formatDate(project.plannedStart)}
        onEdit={() =>
          onEdit(
            project.id,
            "plannedStart",
            "Planned Start",
            project.plannedStart,
            "date"
          )
        }
        className={TD_CTR}
      />
      <EditableCell
        value={formatDate((project as any).plannedEnd)}
        onEdit={() =>
          onEdit(
            project.id,
            "hypercareEnd",
            "Planned End",
            (project as any).plannedEnd,
            "date"
          )
        }
        className={TD_CTR}
      />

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
                <td
                  key={`ef-${project.id}-${activeStage.key}`}
                  className="min-w-[80px] border-l-2 border-r border-border bg-[#08b444] px-3 py-3.5 text-center text-[13px] font-semibold text-black"
                >
                  {activeStageData.workPackages.some((wp) =>
                    isWorkPackageChecked(project.id, activeStage.key, wp.id)
                  )
                    ? "X"
                    : ""}
                </td>,
                <td
                  key={`es-${project.id}-${activeStage.key}`}
                  className="min-w-[80px] border-r border-border bg-[#08b444] px-3 py-3.5 text-center text-[13px] text-black"
                >
                  {formatDate((project as any).plannedStart)}
                </td>,
                <td
                  key={`ee-${project.id}-${activeStage.key}`}
                  className="min-w-[80px] border-r border-border bg-[#08b444] px-3 py-3.5 text-center text-[13px] text-black"
                >
                  {formatDate((project as any).plannedEnd)}
                </td>,
                ...activeStageData.workPackages.map((wp) => (
                  <td
                    key={`${project.id}-${activeStage.key}-${wp.id}`}
                    className="min-w-[180px] border-r border-border px-3 py-3.5 text-center align-middle"
                  >
                    <WorkflowCell
                      checked={isWorkPackageChecked(
                        project.id,
                        activeStage.key,
                        wp.id
                      )}
                    />
                  </td>
                )),
              ]
            : []),

          <td
            key={`doi-${project.id}-${stage.key}`}
            className="border-r border-border px-1 py-1.5 text-center"
          >
            <span
              className={[
                "inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-semibold border",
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

      {/* Status */}
      <td className="border-r border-border px-1.5 py-1.5 text-center align-middle">
        <StatusDot status={project.overallStatus} />
      </td>

      {/* Gantt Chart */}
      <td className="border-r border-border px-1.5 py-1.5 text-center align-middle">
        <Link
          to="/projects/$id"
          params={{ id: project.id }}
          className="inline-flex items-center justify-center rounded-md p-1 text-brand transition-colors hover:bg-brand-soft"
          title="View Gantt chart"
        >
          <BarChart2 className="h-3.5 w-3.5" />
        </Link>
      </td>

      {/* Archive */}
      <td className="border-l border-border px-1.5 py-1.5 text-center align-middle">
        {canArchive ? (
          <button
            type="button"
            onClick={() => onArchive(project.id)}
            className="inline-flex items-center justify-center rounded-md p-1 text-muted-foreground transition-colors hover:bg-rag-amber/10 hover:text-rag-amber"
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
