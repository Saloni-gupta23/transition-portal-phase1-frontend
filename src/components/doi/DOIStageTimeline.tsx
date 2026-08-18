//components/doi/DOIStageTimeline.tsx

import { Link } from "@tanstack/react-router";
import { CheckCircle2, ChevronRight, Target } from "lucide-react";
import { Card } from "@/components/ui-kit";
import { DOI_STAGES, STAGE_GRADIENT } from "@/data/doiData";
import { cn } from "@/lib/utils";
import { STAGE_ICONS } from "@/components/doi/doiStage.constants";

interface DOIStageTimelineProps {
  id: string;
  stageKey: string;
  currentStageNumber: number;
  accentGradient: string;
}

export function DOIStageTimeline({
  id,
  stageKey,
  currentStageNumber,
  accentGradient,
}: DOIStageTimelineProps) {
  return (
    <Card className="overflow-hidden">
      <div className={`h-1 w-full bg-gradient-to-r ${accentGradient}`} />
      <div className="px-6 py-4">
        <div className="flex items-center">
          {DOI_STAGES.map((s, i) => {
            const isCurrent = s.key === stageKey;
            const isComplete = s.stage < currentStageNumber;
            const grad = STAGE_GRADIENT[s.accent];
            const Icon = STAGE_ICONS[s.key] ?? Target;

            return (
              <div key={s.key} className="flex flex-1 items-center">
                <Link
                  to="/projects/$id/doi/$stage"
                  params={{ id, stage: s.key }}
                  className="group flex flex-1 flex-col items-center gap-1.5"
                >
                  <div
                    className={cn(
                      "relative flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold transition-all duration-200",
                      isCurrent
                        ? `bg-gradient-to-br ${grad} scale-110 text-white shadow-elevated ring-2 ring-brand/30 ring-offset-2`
                        : isComplete
                          ? "bg-rag-green text-white"
                          : "bg-muted text-muted-foreground group-hover:bg-muted/80",
                    )}
                  >
                    {isComplete ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}

                    {isCurrent && (
                      <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-brand ring-2 ring-card" />
                    )}
                  </div>

                  <span
                    className={cn(
                      "hidden max-w-[72px] text-center text-[10px] font-medium leading-tight md:block",
                      isCurrent ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {s.title}
                  </span>

                  <span
                    className={cn(
                      "hidden text-[9px] md:block",
                      isCurrent
                        ? "font-semibold text-brand-deep"
                        : isComplete
                          ? "text-rag-green"
                          : "text-muted-foreground",
                    )}
                  >
                    {isCurrent
                      ? "Current"
                      : isComplete
                        ? "Done"
                        : `Stage ${s.stage}`}
                  </span>
                </Link>

                {i < DOI_STAGES.length - 1 && (
                  <div
                    className={cn(
                      "mx-1 mb-5 h-0.5 flex-1 rounded-full",
                      isComplete ? "bg-rag-green" : "bg-border",
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
