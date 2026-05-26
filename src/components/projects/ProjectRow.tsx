import { useState, useCallback } from "react";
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
import { doiService } from "@/services/doiService";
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
function WorkflowCell({
  projectId,
  stageKey,
  wpId,
  checked,
  startDate,
  endDate,
  onToggle,
  onDatesUpdated,
}: WorkflowCellProps) {
  const [localStart, setLocalStart] = useState(startDate);
  const [localEnd, setLocalEnd] = useState(endDate);
  const [saving, setSaving] = useState(false);
  const handleBlur = useCallback(
    async (s: string, e: string) => {
      if (s === startDate && e === endDate) return;
      setSaving(true);
      try {
        await doiService.updateWorkflowDates(
          Number(projectId),
          stageKey,
          wpId,
          s || null,
          e || null
        );
        onDatesUpdated(wpId, s, e);
      } catch (err) {
        console.error("Workflow date save failed", err);
      } finally {
        setSaving(false);
      }
    },
    [projectId, stageKey, wpId, startDate, endDate, onDatesUpdated]
  );
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        <input
          type="date"
          value={localStart}
          disabled={saving}
          onChange={(e) => {
            setLocalStart(e.target.value);
            if (localEnd && e.target.value > localEnd) setLocalEnd("");
          }}
          onBlur={() => handleBlur(localStart, localEnd)}
          title="Start date"
          className="h-6 w-[120px] rounded border border-border bg-card px-1.5 text-[11px] outline-none focus:border-ring focus:ring-1 focus:ring-ring/20 disabled:opacity-50"
        />
        <span className="text-[10px] text-muted-foreground">→</span>
        <input
          type="date"
          value={localEnd}
          min={localStart || undefined}
          disabled={saving || !localStart}
          onChange={(e) => setLocalEnd(e.target.value)}
          onBlur={() => handleBlur(localStart, localEnd)}
          title="End date"
          className="h-6 w-[120px] rounded border border-border bg-card px-1.5 text-[11px] outline-none focus:border-ring focus:ring-1 focus:ring-ring/20 disabled:opacity-40"
        />
      </div>
      <div className="flex items-center justify-end gap-2">
        <div className="text-xl font-semibold text-black">
          {checked ? "x" : ""}
        </div>
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground cursor-pointer">
          <span>Done</span>
          <input
            type="checkbox"
            checked={checked}
            onChange={onToggle}
            className="h-4 w-4 rounded border-border"
          />
        </label>
      </div>
      {saving && (
        <span className="text-[9px] text-muted-foreground animate-pulse">
          saving…
        </span>
      )}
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
        value={(project as any).plannedEnd || "—"}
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
                <td className="min-w-[110px] border-l-2 border-r border-border bg-[#08b444] px-4 py-3 text-xl font-semibold text-black">
                  X
                </td>
                <td className="min-w-[130px] border-r border-border bg-[#08b444] px-4 py-3 text-sm text-black">
                  {(project as any).plannedStart}
                </td>
                <td className="min-w-[130px] border-r border-border bg-[#08b444] px-4 py-3 text-sm text-black">
                  {(project as any).plannedEnd || "—"}
                </td>
                {activeStageData.workPackages.map((wp) => {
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
                      className="min-w-[300px] border-r border-border px-4 py-3"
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
      {/* STATUS — moved here between DOI-5 and Archive */}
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
