import { Link } from "@tanstack/react-router";
import { ChevronRight, Lock, BarChart3, Table2 } from "lucide-react";
import { useState, useCallback } from "react";
import { DOI_STAGES, STAGE_GRADIENT } from "@/data/doiData";
import { Card, CardHeader, Button } from "@/components/ui-kit";
import { DOIGantt } from "@/components/DOIGantt";
import { DOIStageMatrix } from "@/components/DOIStageMatrix";
import { useAuth, canEdit } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { doiService, type ApiDOIStage } from "@/services/doiService";

interface DOIPanelProps {
  project: {
    id: string;
    apiId: number;
    currentDOI: number;
    plannedStart: string;
    cutoverDate: string;
    hypercareEnd: string;
    [key: string]: any;
  };
  doiStages: ApiDOIStage[];
  onRefresh: () => void;
}

type ViewMode = "table" | "gantt";

export function DOIPanel({ project, doiStages, onRefresh }: DOIPanelProps) {
  const { user } = useAuth();
  const editable = canEdit(user?.role);

  const [selectedStageKey, setSelectedStageKey] = useState(
    DOI_STAGES.find((s) => s.stage === project.currentDOI)?.key ??
      DOI_STAGES[0].key
  );
  const [viewMode, setViewMode] = useState<ViewMode>("table");

  const activeStage =
    DOI_STAGES.find((s) => s.key === selectedStageKey) ?? DOI_STAGES[0];

  // Find real DOI stage data for selected stage
  const selectedApiStage = doiStages.find(
    (s) => s.stage_key === selectedStageKey
  );

  // Toggle a workflow checkbox
  const handleToggleWorkflow = useCallback(
    async (workflowSeq: number, currentValue: boolean) => {
      try {
        await doiService.toggleWorkflow(
          project.apiId,
          selectedStageKey,
          workflowSeq,
          !currentValue
        );
        onRefresh();
      } catch (e) {
        console.error("Toggle failed", e);
      }
    },
    [project.apiId, selectedStageKey, onRefresh]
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
              <Table2 className="h-4 w-4" />
              Stage table
            </Button>
            <Button
              size="sm"
              variant={viewMode === "gantt" ? "primary" : "outline"}
              onClick={() => setViewMode("gantt")}
            >
              <BarChart3 className="h-4 w-4" />
              Gantt chart
            </Button>
          </div>
        }
      />

      {/* Stage cards */}
      <div className="border-b border-border p-5">
        <div className="grid gap-3 sm:grid-cols-5">
          {DOI_STAGES.map((s) => {
            const isCurrent = s.stage === project.currentDOI;
            const isComplete = s.stage < project.currentDOI;
            const isSelected = s.key === selectedStageKey;
            const grad = STAGE_GRADIENT[s.accent];

            // Real completion from API
            const apiStage = doiStages.find((ds) => ds.stage_key === s.key);
            const pct = apiStage?.completion_pct ?? 0;
            const canOpenStage = isCurrent && editable;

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
                  {canOpenStage ? (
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

      {/* Table or Gantt */}
      <div className="p-5">
        {viewMode === "gantt" ? (
          <DOIGantt project={project} doiStages={doiStages} />
        ) : (
          <DOIStageMatrixReal
            project={project}
            stageKey={selectedStageKey}
            apiStage={selectedApiStage}
            editable={editable}
            onToggle={handleToggleWorkflow}
          />
        )}
      </div>
    </Card>
  );
}

// Inline real stage matrix — replaces the old localStorage-based DOIStageMatrix
function DOIStageMatrixReal({
  project,
  stageKey,
  apiStage,
  editable,
  onToggle,
}: {
  project: any;
  stageKey: string;
  apiStage: ApiDOIStage | undefined;
  editable: boolean;
  onToggle: (seq: number, current: boolean) => void;
}) {
  const stage = DOI_STAGES.find((s) => s.key === stageKey);
  const GREEN = "#08b34b";
  const BLUE = "#dbe9f8";
  const BORDER = "#1f2937";

  if (!stage) return null;

  const workflows = apiStage?.workflows ?? [];
  const allComplete = stage.stage < project.currentDOI;

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-sm">
      <table className="min-w-[900px] w-full border-collapse text-[14px]">
        <thead>
          <tr>
            <th
              className="w-[120px] border px-4 py-4 text-left text-[14px] font-bold"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              {`DOI ${stage.stage}`}
            </th>
            <th
              className="w-[140px] border px-4 py-4 text-left text-[14px] font-bold"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              Start date
            </th>
            <th
              className="w-[140px] border px-4 py-4 text-left text-[14px] font-bold"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              End date
            </th>
            {workflows.map((wf) => (
              <th
                key={wf.workflow_seq}
                className="min-w-[200px] border px-4 py-4 text-left align-top text-[13px] font-semibold leading-5"
                style={{ backgroundColor: BLUE, borderColor: BORDER }}
              >
                {wf.workflow_label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td
              className="border px-4 py-5 text-[18px] font-semibold"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              X
            </td>
            <td
              className="border px-4 py-5 text-[15px]"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              {apiStage?.start_date || project.plannedStart || "—"}
            </td>
            <td
              className="border px-4 py-5 text-[15px]"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              {apiStage?.end_date ||
                project.hypercareEnd ||
                project.cutoverDate ||
                "—"}
            </td>
            {workflows.map((wf) => {
              const checked = allComplete || wf.is_completed;
              return (
                <td
                  key={wf.workflow_seq}
                  className="border px-4 py-5 text-center"
                  style={{ borderColor: BORDER }}
                >
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-[18px] font-semibold">
                      {checked ? "x" : ""}
                    </span>
                    {editable && (
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          onToggle(wf.workflow_seq, wf.is_completed)
                        }
                        className="h-4 w-4 rounded border-border text-brand"
                      />
                    )}
                  </div>
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
