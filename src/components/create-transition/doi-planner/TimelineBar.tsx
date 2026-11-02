// components/create-transition/doi-planner/TimelineBar.tsx

import { cn } from "@/lib/utils";
import { DOI_STAGES, STAGE_GRADIENT } from "@/data/doiData";
import type { DOIPlan } from "./types";
import { formatDMY, formatDateObjDMY } from "@/lib/dateFormat";

interface TimelineBarProps {
  plan: DOIPlan;
  minMs: number;
  spanMs: number;
  maxMs: number;
}

export function TimelineBar({ plan, minMs, spanMs, maxMs }: TimelineBarProps) {
  const dated = DOI_STAGES.flatMap((stage) => {
    const d = plan[stage.key];
    return d?.startDate && d?.endDate ? [{ stage, d }] : [];
  }).sort(
    (a, b) =>
      new Date(a.d.startDate).getTime() - new Date(b.d.startDate).getTime(),
  );
  return (
    <div className="mt-2">
      <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        Stage Timeline
      </div>
      <div className="relative h-5 overflow-hidden rounded-full bg-muted">
        {dated.map(({ stage, d }, i) => {
          // Each segment runs up to the next stage's start (and the last one to
          // the end of the range), so the bar is continuous instead of
          // leaving gaps between stages.
          const startMs = new Date(d.startDate).getTime();
          const isLast = i === dated.length - 1;
          const endMs = isLast
            ? Math.max(maxMs, new Date(d.endDate).getTime())
            : Math.max(
                new Date(dated[i + 1].d.startDate).getTime(),
                new Date(d.endDate).getTime(),
              );
          const left = ((startMs - minMs) / spanMs) * 100;
          const width = ((endMs - startMs) / spanMs) * 100;

          return (
            <div
              key={stage.key}
              title={`${stage.title}: ${formatDMY(d.startDate)} → ${formatDMY(d.endDate)}`}
              className={cn(
                "absolute inset-y-0 bg-gradient-to-r opacity-80",
                i === 0 && "rounded-l-full",
                isLast && "rounded-r-full",
                STAGE_GRADIENT[stage.accent],
              )}
              style={{ left: `${left}%`, width: `${Math.max(width, 1)}%` }}
            />
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>{formatDateObjDMY(new Date(minMs))}</span>
        <span>{formatDateObjDMY(new Date(maxMs))}</span>
      </div>
    </div>
  );
}
