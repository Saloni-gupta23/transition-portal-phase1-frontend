// components/doi-gantt/GanttLegend.tsx
import { STATUS_COLORS, type StatusDotKey } from "./constants";
import { StatusIcon } from "./StatusIcon";

const LEGEND_ITEMS: Array<{ key: StatusDotKey; label: string }> = [
  {
    key: "blocked",
    label: "Delivery not achievable und external/mgmt. support required",
  },
  { key: "progress", label: "Deliver under risk" },
  { key: "done", label: "On track" },
  { key: "empty", label: "Not started" },
  { key: "golive", label: "Go live" },
  { key: "milestone", label: "Milestone completed" },
];

export function GanttLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border/60 bg-surface px-4 py-2.5 text-[11px]">
      {LEGEND_ITEMS.map(({ key, label }) => (
        <div key={key} className="flex items-center gap-1.5">
          <StatusIcon status={key} />
          <span className="text-muted-foreground">{label}</span>
        </div>
      ))}
      {/* Monitoring arrow legend */}
      <div className="flex items-center gap-1.5">
        <svg width="20" height="14" viewBox="0 0 20 14">
          <line
            x1="1"
            y1="7"
            x2="13"
            y2="7"
            stroke="#005f68"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <polygon points="13,3 19,7 13,11" fill="#005f68" />
        </svg>
        <span className="text-muted-foreground">Monitoring ongoing</span>
      </div>
    </div>
  );
}
