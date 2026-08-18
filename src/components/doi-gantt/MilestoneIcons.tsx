// components/doi-gantt/MilestoneIcons.tsx

export const MILESTONE_TEAL = "#005f68";
export const GOLIVE_BLACK = "#000000";

export type MilestoneType = "milestone" | "golive" | "monitoring" | null;

export function TriangleIcon({
  color,
  title,
}: {
  color: string;
  title: string;
}) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 12 12"
      role="img"
      aria-label={title}
      style={{ display: "inline-block", flexShrink: 0 }}
    >
      <title>{title}</title>
      <polygon points="6,1 11,11 1,11" fill={color} />
    </svg>
  );
}

export function CheckboxEmpty() {
  return (
    <span className="inline-flex h-4 w-4 items-center justify-center rounded border-2 border-border bg-card hover:border-brand transition-colors" />
  );
}

export function MonitoringArrow({ active }: { active: boolean }) {
  return (
    <svg
      width="20"
      height="14"
      viewBox="0 0 20 14"
      role="img"
      aria-label={active ? "Monitoring active" : "Set monitoring"}
    >
      <title>{active ? "Monitoring active" : "Set monitoring"}</title>
      <line
        x1="1"
        y1="7"
        x2="13"
        y2="7"
        stroke={active ? MILESTONE_TEAL : "#d1d5db"}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <polygon
        points="13,3 19,7 13,11"
        fill={active ? MILESTONE_TEAL : "#d1d5db"}
      />
    </svg>
  );
}
