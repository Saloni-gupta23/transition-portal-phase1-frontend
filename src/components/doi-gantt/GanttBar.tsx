// components/doi-gantt/GanttBar.tsx
import {
  MILESTONE_TEAL,
  GOLIVE_BLACK,
  type MilestoneType,
} from "./MilestoneIcons";

const BAR_COLOR = "#d1d5db";

interface GanttBarProps {
  colIndex: number;
  firstInRange: number;
  lastInRange: number;
  milestoneType: MilestoneType;
  isLastCol: boolean;
}

export function GanttBarCell({
  colIndex,
  firstInRange,
  lastInRange,
  milestoneType,
  isLastCol,
}: GanttBarProps) {
  const inRange = colIndex >= firstInRange && colIndex <= lastInRange;
  const isFirst = colIndex === firstInRange;
  const isLast = colIndex === lastInRange;

  const showTriangle =
    isLast && (milestoneType === "milestone" || milestoneType === "golive");
  const showMonitoringArrow = isLast && milestoneType === "monitoring";

  return (
    <td
      className="relative bg-card p-0"
      style={{
        height: 34,
        width: 32,
        maxWidth: 32,
        boxShadow: !isLastCol ? `inset -1px 0 0 rgba(0,0,0,0.45)` : "none",
      }}
    >
      {inRange && (
        <Bar
          isFirst={isFirst}
          isLast={isLast}
          showTriangle={showTriangle}
          showMonitoringArrow={showMonitoringArrow}
        />
      )}
      {showTriangle && <BarTriangle milestoneType={milestoneType} />}
      {showMonitoringArrow && <BarMonitoringArrow />}
    </td>
  );
}

// ── Bar segment ───────────────────────────────────────────────────────────────

function Bar({
  isFirst,
  isLast,
  showTriangle,
  showMonitoringArrow,
}: {
  isFirst: boolean;
  isLast: boolean;
  showTriangle: boolean;
  showMonitoringArrow: boolean;
}) {
  const borderRadius = (() => {
    if (isFirst && isLast) return showTriangle ? "3px 0 0 3px" : 3;
    if (isFirst) return "3px 0 0 3px";
    if (isLast) return showTriangle ? "0" : "0 3px 3px 0";
    return 0;
  })();

  return (
    <div
      style={{
        position: "absolute",
        zIndex: 1,
        top: 6,
        bottom: 6,
        left: isFirst ? 3 : 0,
        right: showMonitoringArrow ? 0 : isLast ? (showTriangle ? 2 : 3) : 0,
        borderRadius,
        backgroundColor: BAR_COLOR,
      }}
    />
  );
}

// ── Triangle at bar end ───────────────────────────────────────────────────────

function BarTriangle({ milestoneType }: { milestoneType: MilestoneType }) {
  const color = milestoneType === "golive" ? GOLIVE_BLACK : MILESTONE_TEAL;
  const title = milestoneType === "golive" ? "Go Live" : "Milestone Completed";

  return (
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
      <svg width="13" height="13" viewBox="0 0 12 12" title={title}>
        <polygon points="6,1 11,11 1,11" fill={color} />
      </svg>
    </div>
  );
}

// ── Monitoring arrow at bar end ───────────────────────────────────────────────

function BarMonitoringArrow() {
  return (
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
      <div style={{ width: 14, height: 3, backgroundColor: "#6b7280" }} />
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
  );
}
