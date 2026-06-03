// components/doi-gantt/GanttBodyRow.tsx
import { useState, useRef, useEffect } from "react";
import { StatusIcon } from "./StatusIcon";
import type { GanttCol, GanttRow, GroupedStage } from "./types";

const GRID_LINE = "1px solid rgba(0,0,0,0.45)";
const ROW_LINE = "1px solid rgba(0,0,0,0.18)";
const ROW_H = 34;

const MILESTONE_TEAL = "#005f68";
const GOLIVE_BLACK = "#000000";

interface GanttBodyRowProps {
  group: GroupedStage;
  row: GanttRow;
  rowIndex: number;
  cols: GanttCol[];
  currentDOI: number;
  onStageClick?: (stageKey: string) => void;
}

export function GanttBodyRow({
  group,
  row,
  rowIndex,
  cols,
  currentDOI,
  onStageClick,
}: GanttBodyRowProps) {
  const { stageDef, rows } = group;

  const firstInRange = row.bar
    ? cols.findIndex(
        (c) => c.key >= row.bar!.startKey && c.key <= row.bar!.endKey
      )
    : -1;

  const lastInRange = row.bar
    ? (() => {
        let last = -1;
        cols.forEach((c, i) => {
          if (c.key >= row.bar!.startKey && c.key <= row.bar!.endKey) last = i;
        });
        return last;
      })()
    : -1;

  const hasBar = firstInRange !== -1 && lastInRange !== -1;
  const milestoneType = row.milestoneType ?? null;

  return (
    <tr style={{ borderTop: ROW_LINE, height: ROW_H }}>
      {/* DOI label — rowspan */}
      {rowIndex === 0 && (
        <td
          rowSpan={rows.length}
          className="bg-card p-0"
          style={{
            borderRight: GRID_LINE,
            verticalAlign: "middle",
            height: ROW_H * rows.length,
          }}
        >
          <button
            type="button"
            onClick={() => onStageClick?.(stageDef.key)}
            className="flex h-full w-full items-center gap-2 px-2 py-1 text-left transition-colors hover:bg-muted/20"
          >
            <span className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-border bg-muted text-[9px] font-bold text-foreground">
              {stageDef.stage}
            </span>
            <span className="text-[11px] font-semibold text-foreground leading-tight">
              DOI {stageDef.stage} {stageDef.title}
            </span>
          </button>
        </td>
      )}

      {/* Work package label */}
      <td
        className="bg-card px-2 py-0 align-middle"
        style={{
          borderRight: GRID_LINE,
          height: ROW_H,
          maxWidth: 260,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            overflowX: "auto",
            whiteSpace: "nowrap",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
          className="text-[11px] text-foreground [&::-webkit-scrollbar]:hidden"
        >
          {row.label}
        </div>
      </td>

      {/* Month cells */}
      {cols.map((col, colIndex) => {
        const inRange =
          hasBar && colIndex >= firstInRange && colIndex <= lastInRange;
        const isFirst = colIndex === firstInRange;
        const isLast = colIndex === lastInRange;
        const isLastCol = colIndex === cols.length - 1;

        const isMonitoringLast =
          milestoneType === "monitoring" && isLast && hasBar;

        // Triangle rendered INSIDE last bar cell at right edge
        const showTriangle =
          isLast &&
          hasBar &&
          (milestoneType === "milestone" || milestoneType === "golive");

        return (
          <td
            key={col.key}
            className="relative bg-card p-0"
            style={{
              height: ROW_H,
              width: 32,
              maxWidth: 32,
              boxShadow: !isLastCol
                ? `inset -1px 0 0 rgba(0,0,0,0.45)`
                : "none",
            }}
          >
            {/* Bar */}
            {inRange && (
              <div
                style={{
                  position: "absolute",
                  zIndex: 1,
                  top: 6,
                  bottom: 6,
                  left: isFirst ? 3 : 0,
                  right: isMonitoringLast
                    ? 0
                    : isLast
                      ? showTriangle
                        ? 2
                        : 3
                      : 0,
                  borderRadius:
                    isFirst && isLast
                      ? showTriangle
                        ? "3px 0 0 3px"
                        : 3
                      : isFirst
                        ? "3px 0 0 3px"
                        : isLast
                          ? showTriangle
                            ? "0"
                            : "0 3px 3px 0"
                          : 0,
                  backgroundColor: row.color,
                }}
              />
            )}

            {/* Triangle — inside last bar cell, right edge */}
            {showTriangle && (
              <div
                style={{
                  position: "absolute",
                  zIndex: 3,
                  top: "50%",
                  right: 2,
                  transform: "translateY(-50%)",
                  lineHeight: 0,
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 12 12"
                  title={
                    milestoneType === "golive"
                      ? "Go Live"
                      : "Milestone Completed"
                  }
                >
                  <polygon
                    points="6,1 11,11 1,11"
                    fill={
                      milestoneType === "golive" ? GOLIVE_BLACK : MILESTONE_TEAL
                    }
                  />
                </svg>
              </div>
            )}

            {/* Monitoring arrow — extends from right edge of last bar cell */}
            {isMonitoringLast && (
              <div
                style={{
                  position: "absolute",
                  zIndex: 3,
                  top: "50%",
                  right: -10,
                  transform: "translateY(-50%)",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <div
                  style={{ width: 14, height: 3, backgroundColor: "#6b7280" }}
                />
                <div
                  style={{
                    width: 0,
                    height: 0,
                    borderTop: "5px solid transparent",
                    borderBottom: "5px solid transparent",
                    borderLeft: "7px solid #6b7280",
                  }}
                />
              </div>
            )}
          </td>
        );
      })}

      {/* Status dot */}
      <td
        className="bg-card px-1 text-center align-middle"
        style={{ borderLeft: GRID_LINE, height: ROW_H, width: 52 }}
      >
        <StatusIcon status={row.statusDot} />
      </td>

      {/* Milestone column */}
      <td
        className="bg-card px-1 text-center align-middle"
        style={{ borderLeft: GRID_LINE, height: ROW_H, width: 52 }}
      >
        <MilestoneCell
          milestoneType={milestoneType}
          stageKey={stageDef.key}
          onSet={row.onSetMilestone}
          editable={!!row.onSetMilestone}
        />
      </td>
    </tr>
  );
}

// ── Milestone cell ────────────────────────────────────────────────────────────

interface MilestoneCellProps {
  milestoneType: "milestone" | "golive" | "monitoring" | null;
  stageKey: string;
  onSet?: (type: "milestone" | "golive" | "monitoring" | null) => void;
  editable: boolean;
}

function MilestoneCell({
  milestoneType,
  stageKey,
  onSet,
  editable,
}: MilestoneCellProps) {
  const isMonitoring = stageKey === "monitoring";
  const isExecution = stageKey === "execution";

  if (isMonitoring) {
    return (
      <div className="flex items-center justify-center">
        {editable ? (
          <button
            type="button"
            title={
              milestoneType === "monitoring"
                ? "Clear monitoring"
                : "Set monitoring"
            }
            onClick={() =>
              onSet?.(milestoneType === "monitoring" ? null : "monitoring")
            }
            className="flex items-center justify-center rounded p-0.5 transition-colors hover:bg-muted"
          >
            <MonitoringArrow active={milestoneType === "monitoring"} />
          </button>
        ) : milestoneType === "monitoring" ? (
          <MonitoringArrow active />
        ) : (
          <span className="text-muted-foreground/30 text-[10px]">—</span>
        )}
      </div>
    );
  }

  if (isExecution) {
    return (
      <ExecutionMilestoneCell
        milestoneType={milestoneType}
        onSet={onSet}
        editable={editable}
      />
    );
  }

  // DOI-1, 2, 3 — simple teal milestone toggle
  return (
    <div className="flex items-center justify-center">
      {editable ? (
        <button
          type="button"
          title={
            milestoneType === "milestone"
              ? "Clear milestone"
              : "Mark as milestone"
          }
          onClick={() =>
            onSet?.(milestoneType === "milestone" ? null : "milestone")
          }
          className="flex items-center justify-center"
        >
          {milestoneType === "milestone" ? (
            <TriangleIcon color={MILESTONE_TEAL} title="Milestone Completed" />
          ) : (
            <CheckboxEmpty />
          )}
        </button>
      ) : milestoneType === "milestone" ? (
        <TriangleIcon color={MILESTONE_TEAL} title="Milestone Completed" />
      ) : (
        <span className="text-muted-foreground/30 text-[10px]">—</span>
      )}
    </div>
  );
}

// ── Execution cell with popup ─────────────────────────────────────────────────

function ExecutionMilestoneCell({
  milestoneType,
  onSet,
  editable,
}: {
  milestoneType: "milestone" | "golive" | "monitoring" | null;
  onSet?: (type: "milestone" | "golive" | "monitoring" | null) => void;
  editable: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSelect = (type: "milestone" | "golive" | null) => {
    onSet?.(type);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative flex items-center justify-center">
      {editable ? (
        <button
          type="button"
          title="Set milestone type"
          onClick={() => setOpen((o) => !o)}
          className="flex items-center justify-center"
        >
          {milestoneType === "milestone" ? (
            <TriangleIcon color={MILESTONE_TEAL} title="Milestone Completed" />
          ) : milestoneType === "golive" ? (
            <TriangleIcon color={GOLIVE_BLACK} title="Go Live" />
          ) : (
            <CheckboxEmpty />
          )}
        </button>
      ) : milestoneType === "milestone" ? (
        <TriangleIcon color={MILESTONE_TEAL} title="Milestone Completed" />
      ) : milestoneType === "golive" ? (
        <TriangleIcon color={GOLIVE_BLACK} title="Go Live" />
      ) : (
        <span className="text-muted-foreground/30 text-[10px]">—</span>
      )}

      {open && (
        <div
          className="absolute z-50 bottom-full mb-1 right-0 flex flex-col gap-1 rounded-lg border border-border bg-card p-2 shadow-elevated"
          style={{ minWidth: 148 }}
        >
          <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground px-1 pb-1">
            Select type
          </p>
          <button
            type="button"
            onClick={() => handleSelect("milestone")}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium hover:bg-muted transition-colors text-left"
          >
            <TriangleIcon color={MILESTONE_TEAL} title="" />
            <span>Milestone Completed</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelect("golive")}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium hover:bg-muted transition-colors text-left"
          >
            <TriangleIcon color={GOLIVE_BLACK} title="" />
            <span>Go Live</span>
          </button>
          {milestoneType && (
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-muted transition-colors text-left border-t border-border mt-1 pt-2"
            >
              <span>✕ Clear</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Primitives ────────────────────────────────────────────────────────────────

function TriangleIcon({ color, title }: { color: string; title: string }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 12 12"
      title={title}
      style={{ display: "inline-block", flexShrink: 0 }}
    >
      <polygon points="6,1 11,11 1,11" fill={color} />
    </svg>
  );
}

function CheckboxEmpty() {
  return (
    <span className="inline-flex h-4 w-4 items-center justify-center rounded border-2 border-border bg-card hover:border-brand transition-colors" />
  );
}

function MonitoringArrow({ active }: { active: boolean }) {
  return (
    <svg
      width="20"
      height="14"
      viewBox="0 0 20 14"
      title={active ? "Monitoring active" : "Set monitoring"}
    >
      <line
        x1="1"
        y1="7"
        x2="13"
        y2="7"
        stroke={active ? "#005f68" : "#d1d5db"}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <polygon points="13,3 19,7 13,11" fill={active ? "#005f68" : "#d1d5db"} />
    </svg>
  );
}
