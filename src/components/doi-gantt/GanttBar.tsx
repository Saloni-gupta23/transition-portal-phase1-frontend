// components/doi-gantt/GanttBar.tsx
import { useState } from "react";
import {
  MILESTONE_TEAL,
  GOLIVE_BLACK,
  type MilestoneType,
} from "./MilestoneIcons";

const BAR_COLOR = "#d1d5db";
const ROW_H = 34;

// ── Date helpers ──────────────────────────────────────────────────────────────

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function formatTooltipDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const clean = dateStr.split("T")[0];
  const [y, m, d] = clean.split("-");
  return `${d}/${m}/${y}`;
}

/**
 * Returns the left offset (px) for the START cell of the bar.
 * e.g. April 27 → (26/30) * 32 ≈ 27.7px from left
 */
function startOffset(
  dateStr: string | null | undefined,
  cellWidth: number,
): number {
  if (!dateStr) return 0;
  const clean = dateStr.split("T")[0];
  const d = new Date(clean);
  const day = d.getDate(); // 1-based
  const total = daysInMonth(d.getFullYear(), d.getMonth());
  return ((day - 1) / total) * cellWidth;
}

/**
 * Returns the right offset (px) for the END cell of the bar.
 * e.g. April 27 → ((30-27)/30) * 32 ≈ 3.2px from right
 */
function endOffset(
  dateStr: string | null | undefined,
  cellWidth: number,
): number {
  if (!dateStr) return 0;
  const clean = dateStr.split("T")[0];
  const d = new Date(clean);
  const day = d.getDate();
  const total = daysInMonth(d.getFullYear(), d.getMonth());
  return ((total - day) / total) * cellWidth;
}

// ── Main cell ─────────────────────────────────────────────────────────────────

const CELL_WIDTH = 32;

interface GanttBarCellProps {
  colIndex: number;
  firstInRange: number;
  lastInRange: number;
  milestoneType: MilestoneType;
  isLastCol: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

export function GanttBarCell({
  colIndex,
  firstInRange,
  lastInRange,
  milestoneType,
  isLastCol,
  startDate,
  endDate,
}: GanttBarCellProps) {
  const [hovered, setHovered] = useState(false);

  const inRange = colIndex >= firstInRange && colIndex <= lastInRange;
  const isFirst = colIndex === firstInRange;
  const isLast = colIndex === lastInRange;

  const showTriangle =
    isLast && (milestoneType === "milestone" || milestoneType === "golive");
  const isMonitoring = milestoneType === "monitoring";
  const showMonitoringArrow = isLast && isMonitoring;

  // Date-precise offsets
  const leftPx = isFirst ? startOffset(startDate, CELL_WIDTH) : 0;
  const rightPx = isMonitoring
    ? isLast
      ? 0
      : 0 // monitoring bar runs full width, arrowhead sits at very end
    : isLast
      ? showTriangle
        ? Math.max(endOffset(endDate, CELL_WIDTH), 2)
        : endOffset(endDate, CELL_WIDTH)
      : 0;

  // Border radius — monitoring bar has square ends (arrow tip provides the terminator)
  const borderRadius = (() => {
    if (isMonitoring)
      return isFirst && isLast ? "3px 0 0 3px" : isFirst ? "3px 0 0 3px" : "0";
    if (isFirst && isLast) return showTriangle ? `3px 0 0 3px` : `3px`;
    if (isFirst) return `3px 0 0 3px`;
    if (isLast) return showTriangle ? `0` : `0 3px 3px 0`;
    return 0;
  })();

  // Monitoring bar color — same as regular bar
  const barColor = BAR_COLOR;

  return (
    <td
      className="relative bg-card p-0"
      style={{
        height: ROW_H,
        width: CELL_WIDTH,
        maxWidth: CELL_WIDTH,
        boxShadow: !isLastCol ? `inset -1px 0 0 rgba(0,0,0,0.45)` : "none",
        overflow: showMonitoringArrow ? "visible" : undefined,
      }}
      onMouseEnter={() => inRange && setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Bar segment */}
      {inRange && (
        <div
          style={{
            position: "absolute",
            zIndex: 1,
            top: isMonitoring ? 13 : 6,
            bottom: isMonitoring ? 13 : 6,
            left: leftPx,
            right: rightPx,
            borderRadius,
            backgroundColor: barColor,
          }}
        />
      )}

      {/* Triangle at bar end — inside last cell */}
      {showTriangle && (
        <BarTriangle
          milestoneType={milestoneType}
          rightPx={Math.max(rightPx - 13, 0)}
        />
      )}

      {/* Monitoring arrow extending from last cell */}
      {showMonitoringArrow && <BarMonitoringArrow />}

      {/* Hover tooltip — shows on any cell in range */}
      {inRange && hovered && startDate && (
        <BarTooltip
          startDate={startDate}
          endDate={endDate}
          isFirst={isFirst}
          isLast={isLast}
          totalCols={lastInRange - firstInRange + 1}
          colPosition={colIndex - firstInRange}
        />
      )}
    </td>
  );
}

// ── Triangle at bar end ───────────────────────────────────────────────────────

function BarTriangle({
  milestoneType,
  rightPx,
}: {
  milestoneType: MilestoneType;
  rightPx: number;
}) {
  const color = milestoneType === "golive" ? GOLIVE_BLACK : MILESTONE_TEAL;
  const title = milestoneType === "golive" ? "Go Live" : "Milestone Completed";

  return (
    <div
      style={{
        position: "absolute",
        zIndex: 3,
        top: "50%",
        right: rightPx + 2,
        transform: "translateY(-50%)",
        lineHeight: 0,
      }}
    >
      <svg
        width="13"
        height="13"
        viewBox="0 0 12 12"
        role="img"
        aria-label={title}
      >
        <title>{title}</title>
        <polygon points="6,1 11,11 1,11" fill={color} />
      </svg>
    </div>
  );
}

// ── Monitoring arrow ──────────────────────────────────────────────────────────

function BarMonitoringArrow() {
  return (
    <div
      style={{
        position: "absolute",
        zIndex: 3,
        top: "50%",
        right: -12,
        transform: "translateY(-50%)",
        display: "flex",
        alignItems: "center",
        overflow: "visible",
      }}
    >
      <div
        style={{
          width: 0,
          height: 0,
          borderTop: "9px solid transparent",
          borderBottom: "9px solid transparent",
          borderLeft: `13px solid ${BAR_COLOR}`,
          flexShrink: 0,
        }}
      />
    </div>
  );
}

// ── Hover tooltip ─────────────────────────────────────────────────────────────

function BarTooltip({
  startDate,
  endDate,
  isFirst,
  isLast,
  totalCols,
  colPosition,
}: {
  startDate: string | null | undefined;
  endDate: string | null | undefined;
  isFirst: boolean;
  isLast: boolean;
  totalCols: number;
  colPosition: number;
}) {
  const start = formatTooltipDate(startDate);
  const end = formatTooltipDate(endDate);

  // Align tooltip: left-align on first third, right-align on last third, center otherwise
  const alignment: "left" | "center" | "right" =
    totalCols === 1
      ? "center"
      : colPosition === 0
        ? "left"
        : colPosition === totalCols - 1
          ? "right"
          : "center";

  const posStyle: React.CSSProperties =
    alignment === "left"
      ? { left: 0 }
      : alignment === "right"
        ? { right: 0 }
        : { left: "50%", transform: "translateX(-50%)" };

  return (
    <div
      style={{
        position: "absolute",
        bottom: "calc(100% + 4px)",
        zIndex: 50,
        pointerEvents: "none",
        whiteSpace: "nowrap",
        ...posStyle,
      }}
    >
      {/* Tooltip box */}
      <div
        style={{
          backgroundColor: "#1f2937",
          color: "#f9fafb",
          fontSize: 10,
          fontWeight: 500,
          padding: "3px 7px",
          borderRadius: 5,
          boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
          lineHeight: 1.5,
        }}
      >
        {start}
        {end && end !== start && <> → {end}</>}
      </div>
      {/* Arrow */}
      <div
        style={{
          position: "absolute",
          top: "100%",
          left:
            alignment === "left" ? 10 : alignment === "right" ? "auto" : "50%",
          right: alignment === "right" ? 10 : "auto",
          transform: alignment === "center" ? "translateX(-50%)" : "none",
          width: 0,
          height: 0,
          borderLeft: "4px solid transparent",
          borderRight: "4px solid transparent",
          borderTop: "4px solid #1f2937",
        }}
      />
    </div>
  );
}
