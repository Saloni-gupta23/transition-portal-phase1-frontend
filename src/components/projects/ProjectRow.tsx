// components/projects/ProjectRow.tsx
import { Link } from "@tanstack/react-router";
import { BarChart2 } from "lucide-react";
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

const DOI_DATE_BG = "#e8f6f7";
const DOI_WF_BG = "#f0fafa";

type RagValue = "green" | "amber" | "red" | null;

const TICK_COLORS: Record<string, { bg: string; border: string }> = {
  green: { bg: "#96be0d", border: "#7fa50b" },
  amber: { bg: "#f3af12", border: "#e29f0c" },
  red: { bg: "#ef4444", border: "#dc2626" },
};

function formatDate(value?: string | number | null) {
  if (value === undefined || value === null || value === "") return null;
  const str = String(value);
  const raw = str.includes("T") ? str.split("T")[0] : str;
  const parts = raw.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0].slice(2)}`;
  return raw;
}

// ── Colored workflow tick circle ──────────────────────────────────────────────

interface WorkflowCellProps {
  checked: boolean;
  tickColor?: RagValue;
  editable?: boolean;
  onSetColor?: (color: RagValue) => void;
}

function WorkflowCell({
  checked,
  tickColor,
  editable,
  onSetColor,
}: WorkflowCellProps) {
  const [open, setOpen] = useState(false);
  const [popupPos, setPopupPos] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleClick = (e: React.MouseEvent) => {
    if (!editable || !checked) return;
    e.stopPropagation();
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPopupPos({ top: rect.top - 8, left: rect.left + rect.width / 2 });
    }
    setOpen((o) => !o);
  };

  if (!checked) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-border/40 bg-white/60" />
    );
  }

  const colors = tickColor
    ? TICK_COLORS[tickColor]
    : { bg: "#0a7c86", border: "#005f68" };

  const circle = (
    <span
      className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white text-[11px] font-bold shadow-sm"
      style={{
        backgroundColor: colors.bg,
        border: `2px solid ${colors.border}`,
      }}
    >
      ✓
    </span>
  );

  if (!editable) return circle;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleClick}
        style={{
          background: "none",
          border: "none",
          padding: 0,
          cursor: checked ? "pointer" : "default",
        }}
      >
        {circle}
      </button>

      {open &&
        popupPos &&
        createPortal(
          <div
            ref={popupRef}
            style={{
              position: "fixed",
              top: popupPos.top,
              left: popupPos.left,
              transform: "translate(-50%, -100%)",
              zIndex: 9999,
            }}
          >
            <div
              style={{
                backgroundColor: "var(--color-card)",
                border: "1px solid var(--color-border)",
                borderRadius: 8,
                padding: "6px 8px",
                boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              {(["green", "amber", "red"] as const).map((val) => {
                const c = TICK_COLORS[val];
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSetColor?.(tickColor === val ? null : val);
                      setOpen(false);
                    }}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: "50%",
                      backgroundColor: c.bg,
                      border: `2px solid ${c.border}`,
                      boxShadow:
                        tickColor === val
                          ? `0 0 0 2px white, 0 0 0 4px ${c.border}`
                          : "none",
                      cursor: "pointer",
                      outline: "none",
                      transition: "transform 0.1s",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.transform = "scale(1.2)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.transform = "scale(1)")
                    }
                  />
                );
              })}
            </div>
            <div
              style={{
                position: "absolute",
                bottom: -5,
                left: "50%",
                transform: "translateX(-50%)",
                width: 0,
                height: 0,
                borderLeft: "5px solid transparent",
                borderRight: "5px solid transparent",
                borderTop: "5px solid var(--color-border)",
              }}
            />
          </div>,
          document.body
        )}
    </>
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
  if (isViewer)
    return (
      <td className={className}>
        <span>{value || "—"}</span>
      </td>
    );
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
  getWorkflowTickColor: (
    projectId: string,
    stageKey: string,
    wpId: number
  ) => RagValue;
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
  onSetTransitionRag: (projectId: string, color: RagValue) => void;
}

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Archive } from "lucide-react";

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
  getWorkflowTickColor,
  getTransitionRagStatus,
  onToggleWorkPackage,
  onWorkflowDatesUpdated,
  onSetWorkflowTickColor,
  onSetTransitionRag,
}: ProjectRowProps) {
  const plannedEnd = (project as any).plannedEnd as string | undefined;
  const ragStatus = getTransitionRagStatus(project.id);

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

      {/* DOI columns */}
      {DOI_COLUMNS.map((stage, indexInLoop) => {
        const insertBeforeThis = expandedIndex === indexInLoop;
        return [
          ...(insertBeforeThis && activeStage && activeStageData
            ? (() => {
                const { start: stageStart, end: stageEnd } = getStageStartEnd(
                  activeStage.key
                );
                return [
                  <td
                    key={`es-${project.id}-${activeStage.key}`}
                    className="min-w-[100px] border-l-2 border-r border-border/30 px-3 py-3.5 text-center align-middle"
                    style={{
                      backgroundColor: DOI_DATE_BG,
                      borderLeftColor: "#0a7c86",
                    }}
                  >
                    {formatDate(stageStart) ? (
                      <span className="text-[13px] font-semibold text-[#0a7c86]">
                        {formatDate(stageStart)}
                      </span>
                    ) : (
                      <span className="text-[12px] text-muted-foreground/40 italic">
                        —
                      </span>
                    )}
                  </td>,
                  <td
                    key={`ee-${project.id}-${activeStage.key}`}
                    className="min-w-[100px] border-r border-border/30 px-3 py-3.5 text-center align-middle"
                    style={{ backgroundColor: DOI_DATE_BG }}
                  >
                    {formatDate(stageEnd) ? (
                      <span className="text-[13px] font-semibold text-[#0a7c86]">
                        {formatDate(stageEnd)}
                      </span>
                    ) : (
                      <span className="text-[12px] text-muted-foreground/40 italic">
                        —
                      </span>
                    )}
                  </td>,
                  ...activeStageData.workPackages.map((wp) => {
                    const checked = isWorkPackageChecked(
                      project.id,
                      activeStage.key,
                      wp.id
                    );
                    const tickColor = getWorkflowTickColor(
                      project.id,
                      activeStage.key,
                      wp.id
                    );
                    return (
                      <td
                        key={`${project.id}-${activeStage.key}-${wp.id}`}
                        className="min-w-[160px] border-r border-border/20 px-3 py-3.5 text-center align-middle"
                        style={{ backgroundColor: DOI_WF_BG }}
                      >
                        <WorkflowCell
                          checked={checked}
                          tickColor={tickColor}
                          editable={!isViewer}
                          onSetColor={(color) =>
                            onSetWorkflowTickColor(
                              project.id,
                              activeStage.key,
                              wp.id,
                              color
                            )
                          }
                        />
                      </td>
                    );
                  }),
                ];
              })()
            : []),
          <td
            key={`doi-${project.id}-${stage.key}`}
            className="border-r border-border px-1.5 py-3.5 text-center align-middle"
          >
            {(() => {
              const stageDef = DOI_STAGES.find((s) => s.key === stage.key);
              const stageWorkflows = stageDef?.workflows ?? [];
              const allTicked =
                stageWorkflows.length > 0 &&
                stageWorkflows.every((wf) =>
                  isWorkPackageChecked(project.id, stage.key, wf.id)
                );
              const badge = allTicked ? (
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white text-[12px] font-bold shadow-sm">
                  ✓
                </span>
              ) : null;
              return isViewer ? (
                badge
              ) : (
                <Link
                  to="/projects/$id/update"
                  params={{ id: project.id }}
                  title="Click to update"
                >
                  {badge}
                </Link>
              );
            })()}
          </td>,
        ];
      })}

      {/* STATUS — now manual RAG color selection */}
      <td className="border-r border-border px-3 py-3.5 text-center align-middle">
        <StatusDot
          status={project.overallStatus}
          plannedEnd={plannedEnd}
          ragStatus={ragStatus}
          editable={!isViewer}
          onSetRag={(color) => onSetTransitionRag(project.id, color)}
        />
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
