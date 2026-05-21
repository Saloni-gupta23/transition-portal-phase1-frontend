import { Link } from "@tanstack/react-router";
import { ChevronRight, Lock, BarChart3, Table2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { Project } from "@/data/mock";
import { DOI_STAGES, STAGE_GRADIENT } from "@/data/doiData";
import { getStageCompletion } from "@/data/doiStageData";
import { Card, CardHeader, Button } from "@/components/ui-kit";
import { DOIGantt } from "@/components/DOIGantt";
import { DOIStageMatrix } from "@/components/DOIStageMatrix";
import { useAuth, canEdit } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface DOIPanelProps {
  project: Project;
}

type ViewMode = "table" | "gantt";

export function DOIPanel({ project }: DOIPanelProps) {
  const { user } = useAuth();
  const editable = canEdit(user?.role);
  const [selectedStage, setSelectedStage] = useState(
    DOI_STAGES.find((s) => s.stage === project.currentDOI)?.key ??
      DOI_STAGES[0].key
  );
  const [viewMode, setViewMode] = useState<ViewMode>("table");

  const activeStage = useMemo(
    () => DOI_STAGES.find((s) => s.key === selectedStage) ?? DOI_STAGES[0],
    [selectedStage]
  );

  return (
    <Card>
      <CardHeader
        title="Degree of Implementation (DOI)"
        subtitle={`Selected view: ${activeStage.title} · click a stage card to switch table or open gantt chart`}
        action={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={viewMode === "table" ? "primary" : "outline"}
              onClick={() => setViewMode("table")}
            >
              <Table2 className="h-4 w-4" />
              Show stage table
            </Button>
            <Button
              size="sm"
              variant={viewMode === "gantt" ? "primary" : "outline"}
              onClick={() => setViewMode("gantt")}
            >
              <BarChart3 className="h-4 w-4" />
              Show gantt chart
            </Button>
          </div>
        }
      />

      <div className="border-b border-border p-5">
        <div className="grid gap-3 sm:grid-cols-5">
          {DOI_STAGES.map((s) => {
            const isCurrent = s.stage === project.currentDOI;
            const isComplete = s.stage < project.currentDOI;
            const isSelected = s.key === selectedStage;
            const grad = STAGE_GRADIENT[s.accent];
            const pct = getStageCompletion(project.id, s.key);
            const canOpenStage = isCurrent && editable;

            return (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  setSelectedStage(s.key);
                  setViewMode("table");
                }}
                className={cn(
                  "group relative overflow-hidden rounded-lg border p-3 text-left transition-all duration-150 hover:shadow-elevated",
                  isSelected
                    ? "border-brand bg-brand-soft shadow-card"
                    : "border-border bg-surface hover:bg-muted/30"
                )}
              >
                <div
                  className={cn(
                    "absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r",
                    grad
                  )}
                />

                <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  DOI {s.stage}
                </div>

                <div
                  className={cn(
                    "mb-2 flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold",
                    isCurrent
                      ? `bg-gradient-to-br ${grad} text-white`
                      : isComplete
                        ? "text-white"
                        : "bg-muted text-muted-foreground"
                  )}
                  style={
                    isComplete && !isCurrent
                      ? { backgroundColor: "#34a8b2" }
                      : undefined
                  }
                >
                  {isComplete ? "✓" : s.stage}
                </div>

                <div className="text-[11px] font-semibold leading-tight text-foreground">
                  {s.title}
                </div>

                <div className="mt-1 flex items-center justify-between">
                  <span
                    className={cn(
                      "text-[10px]",
                      isCurrent
                        ? "font-medium text-brand-deep"
                        : "text-muted-foreground"
                    )}
                  >
                    {isSelected
                      ? "Selected"
                      : isCurrent
                        ? "In progress"
                        : isComplete
                          ? "Complete"
                          : "Upcoming"}
                  </span>

                  {canOpenStage ? (
                    <Link
                      to="/projects/$id/doi/$stage"
                      params={{ id: project.id, stage: s.key }}
                      className="rounded p-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ChevronRight className="h-3 w-3 text-muted-foreground group-hover:text-foreground" />
                    </Link>
                  ) : (
                    <Lock className="h-3 w-3 text-muted-foreground/50" />
                  )}
                </div>

                {pct > 0 && (
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full bg-gradient-to-r transition-all",
                        grad
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-5">
        {viewMode === "gantt" ? (
          <DOIGantt project={project} />
        ) : (
          <DOIStageMatrix project={project} stageKey={selectedStage} />
        )}
      </div>
    </Card>
  );
}
