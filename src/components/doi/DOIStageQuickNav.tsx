//components/doi/DOIStageQuickNav.tsx

import { Link } from "@tanstack/react-router";
import { CheckCircle2, ChevronRight, Target } from "lucide-react";
import { Card, CardHeader } from "@/components/ui-kit";
import { DOI_STAGES, STAGE_GRADIENT, STAGE_SOFT_COLORS } from "@/data/doiData";
import { cn } from "@/lib/utils";
import { STAGE_ICONS } from "@/components/doi/doiStage.constants";

interface DOIStageQuickNavProps {
  id: string;
  stageKey: string;
  currentStageNumber: number;
}

export function DOIStageQuickNav({
  id,
  stageKey,
  currentStageNumber,
}: DOIStageQuickNavProps) {
  return (
    <Card>
      <CardHeader title="All DOI Stages" subtitle="Navigate between stages" />
      <div className="grid gap-2 p-4 sm:grid-cols-5">
        {DOI_STAGES.map((s) => {
          const isCurrent = s.key === stageKey;
          const isComplete = s.stage < currentStageNumber;
          const grad = STAGE_GRADIENT[s.accent];
          const Icon = STAGE_ICONS[s.key] ?? Target;

          return (
            <Link
              key={s.key}
              to="/projects/$id/doi/$stage"
              params={{ id, stage: s.key }}
              className={cn(
                "group relative overflow-hidden rounded-lg border p-3 transition-all duration-150 hover:shadow-elevated",
                isCurrent
                  ? "border-brand/30 bg-brand-soft"
                  : "border-border bg-surface hover:bg-muted/30",
              )}
            >
              <div
                className={cn(
                  "absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r",
                  grad,
                )}
              />
              <div
                className={cn(
                  "mb-2 flex h-7 w-7 items-center justify-center rounded-full",
                  isCurrent
                    ? `bg-gradient-to-br ${grad} text-white`
                    : isComplete
                      ? "bg-rag-green text-white"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {isComplete ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Icon className="h-3.5 w-3.5" />
                )}
              </div>

              <div className="text-[11px] font-semibold leading-tight text-foreground">
                {s.title}
              </div>

              <div
                className={cn(
                  "mt-1 text-[10px]",
                  isCurrent
                    ? "font-medium text-brand-deep"
                    : "text-muted-foreground",
                )}
              >
                {isCurrent
                  ? "In progress"
                  : isComplete
                    ? "Complete"
                    : "Upcoming"}
              </div>

              <ChevronRight className="absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground/40 transition-colors group-hover:text-muted-foreground" />
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
