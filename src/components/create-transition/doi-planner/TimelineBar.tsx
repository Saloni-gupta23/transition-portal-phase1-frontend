// components/create-transition/doi-planner/TimelineBar.tsx

import { cn } from "@/lib/utils";
import { DOI_STAGES, STAGE_GRADIENT } from "@/data/doiData";
import type { DOIPlan } from "./types";

interface TimelineBarProps {
  plan: DOIPlan;
  minMs: number;
  spanMs: number;
  maxMs: number;
}

export function TimelineBar({ plan, minMs, spanMs, maxMs }: TimelineBarProps) {
  return (
    <div className="mt-2">
      <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        Stage Timeline
      </div>
      <div className="relative h-5 overflow-hidden rounded-full bg-muted">
        {DOI_STAGES.map((stage) => {
          const d = plan[stage.key];
          if (!d?.startDate || !d?.endDate) return null;

          const left =
            ((new Date(d.startDate).getTime() - minMs) / spanMs) * 100;
          const width =
            ((new Date(d.endDate).getTime() - new Date(d.startDate).getTime()) /
              spanMs) *
            100;

          return (
            <div
              key={stage.key}
              title={`${stage.title}: ${d.startDate} → ${d.endDate}`}
              className={cn(
                "absolute top-0.5 bottom-0.5 rounded-full bg-gradient-to-r opacity-80",
                STAGE_GRADIENT[stage.accent],
              )}
              style={{ left: `${left}%`, width: `${Math.max(width, 1)}%` }}
            />
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>
          {new Date(minMs).toLocaleDateString(undefined, {
            month: "short",
            year: "numeric",
          })}
        </span>
        <span>
          {new Date(maxMs).toLocaleDateString(undefined, {
            month: "short",
            year: "numeric",
          })}
        </span>
      </div>
    </div>
  );
}
