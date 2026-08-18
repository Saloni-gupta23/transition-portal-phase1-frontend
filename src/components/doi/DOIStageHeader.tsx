//components/doi/DOIStageHeader.tsx

import { Calendar, Target } from "lucide-react";
import { Card } from "@/components/ui-kit";
import { STAGE_SOFT_COLORS } from "@/data/doiData";
import { cn } from "@/lib/utils";
import { STAGE_ICONS } from "@/components/doi/doiStage.constants";

interface DOIStageHeaderProps {
  stageKey: string;
  stageNumber: number;
  pageTitle: string;
  pageSubtitle: string;
  accent: keyof typeof STAGE_SOFT_COLORS;
  accentGradient: string;
  completionPct: number;
  checkedCount: number;
  totalItems: number;
  startDate: string;
  endDate: string;
  editable: boolean;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
}

export function DOIStageHeader({
  stageKey,
  stageNumber,
  pageTitle,
  pageSubtitle,
  accent,
  accentGradient,
  completionPct,
  checkedCount,
  totalItems,
  startDate,
  endDate,
  editable,
  onStartDateChange,
  onEndDateChange,
}: DOIStageHeaderProps) {
  const softColor = STAGE_SOFT_COLORS[accent];
  const StageIcon = STAGE_ICONS[stageKey] ?? Target;

  const R = 28;
  const circ = 2 * Math.PI * R;

  return (
    <Card className="overflow-hidden">
      <div className={`h-1.5 w-full bg-gradient-to-r ${accentGradient}`} />

      <div className="flex flex-wrap items-start justify-between gap-6 p-6">
        <div className="flex items-start gap-5">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 72 72">
              <circle
                cx="36"
                cy="36"
                r={R}
                fill="none"
                stroke="var(--color-border)"
                strokeWidth="5"
              />
              <circle
                cx="36"
                cy="36"
                r={R}
                fill="none"
                stroke={
                  completionPct === 100
                    ? "var(--color-rag-green)"
                    : "var(--color-brand)"
                }
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={circ * (1 - completionPct / 100)}
                className="transition-all duration-700"
              />
            </svg>

            <div className="absolute flex flex-col items-center">
              <span className="text-base font-bold leading-none">
                {completionPct}%
              </span>
              <span className="mt-0.5 text-[9px] uppercase tracking-wide text-muted-foreground">
                done
              </span>
            </div>
          </div>

          <div>
            <div
              className={cn(
                "mb-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                softColor,
              )}
            >
              <StageIcon className="h-3 w-3" />
              Stage {stageNumber} of 5
            </div>

            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
              {pageTitle}
            </h1>

            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
              {pageSubtitle}
            </p>

            <div className="mt-3 flex items-center gap-3">
              <div className="h-1.5 w-48 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full rounded-full bg-gradient-to-r transition-all duration-700",
                    accentGradient,
                  )}
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <span className="text-xs text-muted-foreground">
                {checkedCount} / {totalItems} items complete
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Stage Start Date
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                disabled={!editable}
                className="h-9 rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Stage End Date
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => onEndDateChange(e.target.value)}
                disabled={!editable || !startDate}
                className="h-9 rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-40"
              />
            </div>
          </div>

          {startDate && endDate && (
            <div className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3 text-brand" />
              <span>
                {new Date(startDate).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
                {" → "}
                {new Date(endDate).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
