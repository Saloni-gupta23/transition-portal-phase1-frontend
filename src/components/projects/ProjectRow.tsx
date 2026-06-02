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

// Match header colors exactly
const DOI_DATE_BG = "#e8f6f7"; // start/end date cells — light teal
const DOI_WF_BG = "#f0fafa"; // workflow checkbox cells — even lighter teal

function formatDate(value?: string | number | null) {
  if (value === undefined || value === null || value === "") return null;
  const str = String(value);
  const raw = str.includes("T") ? str.split("T")[0] : str;
  const parts = raw.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0].slice(2)}`;
  return raw;
}

function WorkflowCell({ checked }: { checked: boolean }) {
  return (
    <div className="flex items-center justify-center">
      {checked ? (
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0a7c86] text-white text-[11px] font-bold shadow-sm">
          ✓
        </span>
      ) : (
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-border/40 bg-white/60" />
      )}
    </div>
  );
}

function ClickCell({
  value,
  projectId,
  className,
  isViewer,
}: {
  value?: string | number | null;
  projectId: string;
  className?: string;
  isViewer?: boolean;
}) {
  if (isViewer) {
    return (
      <td className={className}>
        <span>{value || "—"}</span>
      </td>
    );
  }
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
  isViewer?: boolean;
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
  isViewer = false,
  onArchive,
  onEdit,
  isWorkPackageChecked,
  getWorkflowDates,
  onToggleWorkPackage,
  onWorkflowDatesUpdated,
}: ProjectRowProps) {
  const plannedEnd = (project as any).plannedEnd as string | undefined;

  // Derive DOI stage start = first workflow startDate
  // Derive DOI stage end = latest endDate across all workflows
  const getStageStartEnd = (stageKey: string) => {
    if (!activeStageData) return { start: null, end: null };
    const wps = activeStageData.workPackages;
    if (!wps.length) return { start: null, end: null };

    const firstWf = getWorkflowDates(project.id, stageKey, wps[0].id);
    const stageStart = firstWf.startDate || null;

    const endDates = wps
      .map((wp) => getWorkflowDates(project.id, stageKey, wp.id).endDate)
      .filter(Boolean);
    const stageEnd = endDates.length
      ? endDates.reduce((max, d) => (d > max ? d : max))
      : null;

    return { start: stageStart, end: stageEnd };
  };

  return (
    <tr className="border-b border-border bg-card align-middle transition-colors hover:bg-muted/20">
      {/* No. */}
      <td className={`${TD_CTR} font-medium text-muted-foreground`}>
        {index + 1}
      </td>

      <ClickCell
        value={project.unit}
        projectId={project.id}
        className={TD}
        isViewer={isViewer}
      />
      <ClickCell
        value={project.vertical}
        projectId={project.id}
        className={TD}
        isViewer={isViewer}
      />
      <ClickCell
        value={project.serviceArea}
        projectId={project.id}
        className={TD}
        isViewer={isViewer}
      />
      <ClickCell
        value={project.jobPosition}
        projectId={project.id}
        className={TD}
        isViewer={isViewer}
      />
      <ClickCell
        value={project.responsibleSSC}
        projectId={project.id}
        className={TD}
        isViewer={isViewer}
      />
      <ClickCell
        value={project.responsibleHQ}
        projectId={project.id}
        className={TD}
        isViewer={isViewer}
      />
      <ClickCell
        value={project.requiredFTE}
        projectId={project.id}
        className={TD_CTR}
        isViewer={isViewer}
      />
      <ClickCell
        value={project.capacityType}
        projectId={project.id}
        className={TD}
        isViewer={isViewer}
      />
      <ClickCell
        value={formatDate(project.plannedStart) ?? "—"}
        projectId={project.id}
        className={TD_CTR}
        isViewer={isViewer}
      />
      <ClickCell
        value={formatDate(plannedEnd) ?? "—"}
        projectId={project.id}
        className={TD_CTR}
        isViewer={isViewer}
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
            ? (() => {
                const { start: stageStart, end: stageEnd } = getStageStartEnd(
                  activeStage.key
                );
                const startFmt = formatDate(stageStart);
                const endFmt = formatDate(stageEnd);

                return [
                  // DOI Stage Start cell
                  <td
                    key={`es-${project.id}-${activeStage.key}`}
                    className="min-w-[100px] border-l-2 border-r border-border/30 px-3 py-3.5 text-center align-middle"
                    style={{
                      backgroundColor: DOI_DATE_BG,
                      borderLeftColor: "#0a7c86",
                    }}
                  >
                    {startFmt ? (
                      <span className="text-[13px] font-semibold text-[#0a7c86]">
                        {startFmt}
                      </span>
                    ) : (
                      <span className="text-[12px] text-muted-foreground/40 italic">
                        —
                      </span>
                    )}
                  </td>,

                  // DOI Stage End cell
                  <td
                    key={`ee-${project.id}-${activeStage.key}`}
                    className="min-w-[100px] border-r border-border/30 px-3 py-3.5 text-center align-middle"
                    style={{ backgroundColor: DOI_DATE_BG }}
                  >
                    {endFmt ? (
                      <span className="text-[13px] font-semibold text-[#0a7c86]">
                        {endFmt}
                      </span>
                    ) : (
                      <span className="text-[12px] text-muted-foreground/40 italic">
                        —
                      </span>
                    )}
                  </td>,

                  // Per-workflow checkbox cells
                  ...activeStageData.workPackages.map((wp) => (
                    <td
                      key={`${project.id}-${activeStage.key}-${wp.id}`}
                      className="min-w-[160px] border-r border-border/20 px-3 py-3.5 text-center align-middle"
                      style={{ backgroundColor: DOI_WF_BG }}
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
                ];
              })()
            : []),

          // DOI badge
          <td
            key={`doi-${project.id}-${stage.key}`}
            className="border-r border-border px-1.5 py-3.5 text-center"
          >
            {isViewer ? (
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
            ) : (
              <Link
                to="/projects/$id/update"
                params={{ id: project.id }}
                title="Click to update"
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
            )}
          </td>,
        ];
      })}

      {/* Status dot */}
      <td className="border-r border-border px-3 py-3.5 text-center align-middle">
        {isViewer ? (
          <StatusDot status={project.overallStatus} plannedEnd={plannedEnd} />
        ) : (
          <Link
            to="/projects/$id/update"
            params={{ id: project.id }}
            title="Click to update"
          >
            <StatusDot status={project.overallStatus} plannedEnd={plannedEnd} />
          </Link>
        )}
      </td>

      {/* Gantt */}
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
