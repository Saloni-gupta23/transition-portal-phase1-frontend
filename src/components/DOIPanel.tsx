import { Link } from "@tanstack/react-router";
import { ChevronRight, Lock, BarChart3, Table2 } from "lucide-react";
import { useState, useCallback, useEffect, useMemo } from "react";
import { DOI_STAGES, STAGE_GRADIENT } from "@/data/doiData";
import { Card, CardHeader, Button } from "@/components/ui-kit";
import { DOIGantt } from "@/components/DOIGantt";
import { DOIStageMatrix } from "@/components/doi/DOIStageMatrix";
import { useAuth, canEdit } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { doiService, type ApiDOIStage } from "@/services/doiService";

function fmtDate(d: string | null | undefined): string {
  if (!d) return "";
  return d.split("T")[0];
}

// Get the effective end date of a stage — from stage-level date OR last workflow end date
function getEffectiveEndDate(stage: ApiDOIStage | undefined): string {
  if (!stage) return "";
  if (stage.end_date) return fmtDate(stage.end_date);
  // Fall back to last workflow with an end date
  const wfsWithEnd = stage.workflows.filter((w) => w.end_date);
  if (wfsWithEnd.length > 0)
    return fmtDate(wfsWithEnd[wfsWithEnd.length - 1].end_date);
  return "";
}

// Get the effective start date of a stage — from stage-level date OR first workflow start date
function getEffectiveStartDate(stage: ApiDOIStage | undefined): string {
  if (!stage) return "";
  if (stage.start_date) return fmtDate(stage.start_date);
  const firstWithStart = stage.workflows.find((w) => w.start_date);
  return firstWithStart ? fmtDate(firstWithStart.start_date) : "";
}

interface DOIPanelProps {
  project: {
    id: string;
    apiId: number;
    currentDOI: number;
    plannedStart: string;
    plannedEnd?: string;
    [key: string]: any;
  };
  doiStages: ApiDOIStage[];
  onRefresh: () => void;
}

type ViewMode = "table" | "gantt";

export function DOIPanel({
  project,
  doiStages: initialStages,
  onRefresh,
}: DOIPanelProps) {
  const { user } = useAuth();
  const editable = canEdit(user?.role);

  const [selectedStageKey, setSelectedStageKey] = useState(
    DOI_STAGES.find((s) => s.stage === project.currentDOI)?.key ??
      DOI_STAGES[0].key
  );
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [localStages, setLocalStages] = useState<ApiDOIStage[]>(initialStages);

  useEffect(() => {
    setLocalStages(initialStages);
  }, [initialStages.length]);

  const activeStage =
    DOI_STAGES.find((s) => s.key === selectedStageKey) ?? DOI_STAGES[0];
  const selectedApiStage = localStages.find(
    (s) => s.stage_key === selectedStageKey
  );

  // Compute chain boundary dates using EFFECTIVE dates (stage-level OR workflow-derived)
  const { prevStageEnd, nextStageStart } = useMemo(() => {
    const currentStageDef = DOI_STAGES.find((s) => s.key === selectedStageKey);
    const currentNo = currentStageDef?.stage ?? 1;
    const prevDef = DOI_STAGES.find((s) => s.stage === currentNo - 1);
    const nextDef = DOI_STAGES.find((s) => s.stage === currentNo + 1);
    const prevApi = prevDef
      ? localStages.find((s) => s.stage_key === prevDef.key)
      : undefined;
    const nextApi = nextDef
      ? localStages.find((s) => s.stage_key === nextDef.key)
      : undefined;

    return {
      prevStageEnd: getEffectiveEndDate(prevApi) || undefined,
      nextStageStart: getEffectiveStartDate(nextApi) || undefined,
    };
  }, [selectedStageKey, localStages]);

  const handleToggleWorkflow = useCallback(
    async (workflowSeq: number, currentValue: boolean) => {
      const newValue = !currentValue;
      setLocalStages((prev) =>
        prev.map((s) =>
          s.stage_key !== selectedStageKey
            ? s
            : {
                ...s,
                workflows: s.workflows.map((wf) =>
                  wf.workflow_seq !== workflowSeq
                    ? wf
                    : { ...wf, is_completed: newValue }
                ),
                completion_pct: (() => {
                  const wfs = s.workflows.map((wf) =>
                    wf.workflow_seq === workflowSeq
                      ? { ...wf, is_completed: newValue }
                      : wf
                  );
                  const done = wfs.filter((w) => w.is_completed).length;
                  return wfs.length > 0
                    ? Math.round((done / wfs.length) * 100)
                    : 0;
                })(),
              }
        )
      );
      try {
        await doiService.toggleWorkflow(
          project.apiId,
          selectedStageKey,
          workflowSeq,
          newValue
        );
      } catch (e) {
        console.error("Toggle failed", e);
        setLocalStages((prev) =>
          prev.map((s) =>
            s.stage_key !== selectedStageKey
              ? s
              : {
                  ...s,
                  workflows: s.workflows.map((wf) =>
                    wf.workflow_seq !== workflowSeq
                      ? wf
                      : { ...wf, is_completed: currentValue }
                  ),
                }
          )
        );
      }
    },
    [project.apiId, selectedStageKey]
  );

  const handleUpdateStageDates = useCallback(
    async (start: string, end: string) => {
      // Update local state immediately so chain validation reflects new dates
      setLocalStages((prev) =>
        prev.map((s) =>
          s.stage_key !== selectedStageKey
            ? s
            : { ...s, start_date: start || null, end_date: end || null }
        )
      );
      try {
        await doiService.updateStage(project.apiId, selectedStageKey, {
          start_date: start || undefined,
          end_date: end || undefined,
        });
      } catch (e) {
        console.error("Stage date update failed", e);
      }
    },
    [project.apiId, selectedStageKey]
  );

  const handleUpdateWorkflowDates = useCallback(
    async (workflowSeq: number, startDate: string, endDate: string) => {
      // Update local state immediately so stage-level derived dates update too
      setLocalStages((prev) =>
        prev.map((s) =>
          s.stage_key !== selectedStageKey
            ? s
            : {
                ...s,
                workflows: s.workflows.map((wf) =>
                  wf.workflow_seq !== workflowSeq
                    ? wf
                    : {
                        ...wf,
                        start_date: startDate || null,
                        end_date: endDate || null,
                      }
                ),
              }
        )
      );
      try {
        await doiService.updateWorkflowDates(
          project.apiId,
          selectedStageKey,
          workflowSeq,
          startDate || null,
          endDate || null
        );
      } catch (e) {
        console.error("Workflow date failed", e);
      }
    },
    [project.apiId, selectedStageKey]
  );

  return (
    <Card>
      <CardHeader
        title="Degree of Implementation (DOI)"
        subtitle={`Selected view: ${activeStage.title} · click a stage card to switch`}
        action={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={viewMode === "table" ? "primary" : "outline"}
              onClick={() => setViewMode("table")}
            >
              <Table2 className="h-4 w-4" /> Stage table
            </Button>
            <Button
              size="sm"
              variant={viewMode === "gantt" ? "primary" : "outline"}
              onClick={() => setViewMode("gantt")}
            >
              <BarChart3 className="h-4 w-4" /> Gantt chart
            </Button>
          </div>
        }
      />

      {/* Stage selector cards */}
      <div className="border-b border-border p-5">
        <div className="grid gap-3 sm:grid-cols-5">
          {DOI_STAGES.map((s) => {
            const isCurrent = s.stage === project.currentDOI;
            const isComplete = s.stage < project.currentDOI;
            const isSelected = s.key === selectedStageKey;
            const grad = STAGE_GRADIENT[s.accent];
            const apiStage = localStages.find((ds) => ds.stage_key === s.key);
            const pct = apiStage?.completion_pct ?? 0;

            return (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  setSelectedStageKey(s.key);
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
                  {isCurrent && editable ? (
                    <Link
                      to="/projects/$id/doi/$stage"
                      params={{ id: project.id, stage: s.key }}
                      onClick={(e) => e.stopPropagation()}
                      className="rounded p-0.5"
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

      {/* Stage table or Gantt */}
      <div className="p-5">
        {viewMode === "gantt" ? (
          <DOIGantt project={project} doiStages={localStages} />
        ) : (
          <DOIStageMatrix
            project={project}
            stageKey={selectedStageKey}
            apiStage={selectedApiStage}
            editable={editable}
            prevStageEnd={prevStageEnd}
            nextStageStart={nextStageStart}
            onToggle={handleToggleWorkflow}
            onUpdateStageDates={handleUpdateStageDates}
            onUpdateWorkflowDates={handleUpdateWorkflowDates}
          />
        )}
      </div>
    </Card>
  );
}
