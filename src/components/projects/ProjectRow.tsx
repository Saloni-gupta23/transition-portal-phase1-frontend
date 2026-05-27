// components/projects/ProjectRow.tsx

import { Link } from "@tanstack/react-router";
import { Archive, BarChart2 } from "lucide-react";
import { DOI_STAGES } from "@/data/doiData";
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

/** Clickable cell — entire cell navigates to the update form */
function ClickCell({
  value,
  projectId,
  className,
}: {
  value?: string | number | null;
  projectId: string;
  className?: string;
}) {
  return (
    <td className={className}>
      <Link
        to="/projects/$id/update"
        params={{ id: projectId }}
        className="block w-full h-full hover:text-brand transition-colors cursor-pointer"
        title="Click to update this transition"
      >
        {value || "—"}
      </Link>
    </td>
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
      {/* No. — plain, no link */}
      <td className={`${TD_CTR} font-medium text-muted-foreground`}>
        {index + 1}
      </td>

      {/* All value cells — click navigates to update form */}
      <ClickCell value={project.unit} projectId={project.id} className={TD} />
      <ClickCell
        value={project.vertical}
        projectId={project.id}
        className={TD}
      />
      <ClickCell
        value={project.serviceArea}
        projectId={project.id}
        className={TD}
      />
      <ClickCell
        value={project.jobPosition}
        projectId={project.id}
        className={TD}
      />
      <ClickCell
        value={project.responsibleSSC}
        projectId={project.id}
        className={TD}
      />
      <ClickCell
        value={project.responsibleHQ}
        projectId={project.id}
        className={TD}
      />
      <ClickCell
        value={project.requiredFTE}
        projectId={project.id}
        className={TD_CTR}
      />
      <ClickCell
        value={project.capacityType}
        projectId={project.id}
        className={TD}
      />
      <ClickCell
        value={formatDate(project.plannedStart)}
        projectId={project.id}
        className={TD_CTR}
      />
      <ClickCell
        value={formatDate((project as any).plannedEnd)}
        projectId={project.id}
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
                  className="min-w-[80px] border-l-2 border-r border-border bg-[#08b444] px-3 py-3.5 text-center text-sm font-semibold text-black"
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

          // DOI badge — also clickable to update
          <td
            key={`doi-${project.id}-${stage.key}`}
            className="border-r border-border px-1.5 py-3.5 text-center"
          >
            <Link
              to="/projects/$id/update"
              params={{ id: project.id }}
              title="Click to update this transition"
            >
              <span
                className={[
                  "inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-semibold border transition-opacity hover:opacity-80",
                  active
                    ? "border-brand/30 bg-brand-soft text-brand-deep"
                    : done
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-border bg-muted text-muted-foreground",
                ].join(" ")}
              >
                {done ? "Done" : active ? "Current" : "Open"}
              </span>
            </Link>
          </td>,
        ];
      })}

      {/* Status dot — clickable */}
      <td className="border-r border-border px-3 py-3.5 text-center align-middle">
        <Link
          to="/projects/$id/update"
          params={{ id: project.id }}
          title="Click to update"
        >
          <StatusDot status={project.overallStatus} />
        </Link>
      </td>

      {/* Gantt Chart — links to project detail (NOT update) */}
      <td className="border-r border-border px-3 py-3.5 text-center align-middle">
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
      <td className="border-l border-border px-3 py-3.5 text-center align-middle">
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
