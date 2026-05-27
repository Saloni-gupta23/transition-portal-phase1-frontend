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
    </div>
  );
}
