import { Link } from "@tanstack/react-router";
import { ChevronRight, Lock, BarChart3, Table2 } from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import { DOI_STAGES, STAGE_GRADIENT } from "@/data/doiData";
import { Card, CardHeader, Button } from "@/components/ui-kit";
import { DOIGantt } from "@/components/DOIGantt";
import { useAuth, canEdit } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  doiService,
  type ApiDOIStage,
  type ApiDOIWorkflow,
} from "@/services/doiService";

function fmtDate(d: string | null | undefined): string {
  if (!d) return "";
  return d.split("T")[0];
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

  // Sync initial stages on first load
  useEffect(() => {
    setLocalStages(initialStages);
  }, [initialStages.length]);

  const activeStage =
    DOI_STAGES.find((s) => s.key === selectedStageKey) ?? DOI_STAGES[0];
  const selectedApiStage = localStages.find(
    (s) => s.stage_key === selectedStageKey
  );

  // Toggle workflow — local optimistic update, no full refresh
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

  // Update stage-level start/end dates
  const handleUpdateStageDates = useCallback(
    async (start: string, end: string) => {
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

  // Update per-workflow dates
  const handleUpdateWorkflowDates = useCallback(
    async (workflowSeq: number, startDate: string, endDate: string) => {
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

      {/* Stage cards */}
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

      {/* Content */}
      <div className="p-5">
        {viewMode === "gantt" ? (
          <DOIGantt project={project} doiStages={localStages} />
        ) : (
          <DOIStageMatrix
            project={project}
            stageKey={selectedStageKey}
            apiStage={selectedApiStage}
            editable={editable}
            onToggle={handleToggleWorkflow}
            onUpdateStageDates={handleUpdateStageDates}
            onUpdateWorkflowDates={handleUpdateWorkflowDates}
          />
        )}
      </div>
    </Card>
  );
}

function DOIStageMatrix({
  project,
  stageKey,
  apiStage,
  editable,
  onToggle,
  onUpdateStageDates,
  onUpdateWorkflowDates,
}: {
  project: any;
  stageKey: string;
  apiStage: ApiDOIStage | undefined;
  editable: boolean;
  onToggle: (seq: number, current: boolean) => void;
  onUpdateStageDates: (start: string, end: string) => Promise<void>;
  onUpdateWorkflowDates: (
    seq: number,
    start: string,
    end: string
  ) => Promise<void>;
}) {
  const stage = DOI_STAGES.find((s) => s.key === stageKey);
  const GREEN = "#08b34b";
  const BLUE = "#dbe9f8";
  const BORDER = "#1f2937";

  const isDOI1 = stageKey === "strategic-planning";
  const workflows = apiStage?.workflows ?? [];

  // Auto-map: Stage Start = first workflow's start date, Stage End = last workflow's end date
  const firstWfStart =
    workflows.length > 0 ? fmtDate(workflows[0].start_date) : "";
  const lastWfEnd =
    workflows.length > 0
      ? fmtDate(workflows[workflows.length - 1].end_date)
      : "";

  // Priority: DB stage date > first/last workflow date > DOI-1 planned start
  const defaultStart =
    fmtDate(apiStage?.start_date) ||
    firstWfStart ||
    (isDOI1 ? fmtDate(project.plannedStart) : "");
  const defaultEnd = fmtDate(apiStage?.end_date) || lastWfEnd;

  const [stageStart, setStageStart] = useState(defaultStart);
  const [stageEnd, setStageEnd] = useState(defaultEnd);
  const [savingStage, setSavingStage] = useState(false);

  // Sync when stage or workflow dates change
  useEffect(() => {
    const newStart =
      fmtDate(apiStage?.start_date) ||
      firstWfStart ||
      (isDOI1 ? fmtDate(project.plannedStart) : "");
    const newEnd = fmtDate(apiStage?.end_date) || lastWfEnd;
    setStageStart(newStart);
    setStageEnd(newEnd);
  }, [
    stageKey,
    apiStage?.start_date,
    apiStage?.end_date,
    firstWfStart,
    lastWfEnd,
  ]);

  // Save stage dates — called on both onChange and onBlur to fix picker not saving
  const saveStage = async (s: string, e: string) => {
    setSavingStage(true);
    try {
      await onUpdateStageDates(s, e);
    } finally {
      setSavingStage(false);
    }
  };

  if (!stage) return null;

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-sm">
      <table className="min-w-full border-collapse text-[13px]">
        <thead>
          <tr>
            <th
              className="w-[110px] border px-4 py-3 text-left font-bold"
              style={{
                backgroundColor: GREEN,
                borderColor: BORDER,
                color: "#000",
              }}
            >
              DOI {stage.stage}
            </th>
            <th
              className="w-[160px] border px-4 py-3 text-left font-bold"
              style={{
                backgroundColor: GREEN,
                borderColor: BORDER,
                color: "#000",
              }}
            >
              Stage Start
            </th>
            <th
              className="w-[160px] border px-4 py-3 text-left font-bold"
              style={{
                backgroundColor: GREEN,
                borderColor: BORDER,
                color: "#000",
              }}
            >
              Stage End
            </th>
            {workflows.map((wf) => (
              <th
                key={wf.workflow_seq}
                className="min-w-[200px] border px-4 py-3 text-left align-top text-[12px] font-semibold leading-5"
                style={{
                  backgroundColor: BLUE,
                  borderColor: BORDER,
                  color: "#000",
                }}
              >
                {wf.workflow_label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* X + checkbox row */}
          <tr>
            <td
              className="border px-4 py-3 text-[16px] font-semibold"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              X
            </td>
            {/* Stage start — editable, saves on change AND blur */}
            <td
              className="border px-2 py-2"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              {editable ? (
                <input
                  type="date"
                  value={stageStart}
                  disabled={savingStage}
                  onChange={(e) => {
                    const v = e.target.value;
                    setStageStart(v);
                    if (stageEnd && v > stageEnd) setStageEnd("");
                    if (v) saveStage(v, stageEnd);
                  }}
                  onBlur={() => saveStage(stageStart, stageEnd)}
                  style={{
                    backgroundColor: GREEN,
                    border: "none",
                    color: "#000",
                    fontSize: "13px",
                    outline: "none",
                    width: "100%",
                  }}
                  className="h-8 px-2 rounded cursor-pointer disabled:opacity-50"
                />
              ) : (
                <span className="text-[13px]">{stageStart || "—"}</span>
              )}
              {isDOI1 && firstWfStart && (
                <div className="text-[10px] text-emerald-900 mt-0.5">
                  ↑ from workflow 1
                </div>
              )}
            </td>
            {/* Stage end — editable, saves on change AND blur */}
            <td
              className="border px-2 py-2"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              {editable ? (
                <input
                  type="date"
                  value={stageEnd}
                  min={stageStart || undefined}
                  disabled={savingStage}
                  onChange={(e) => {
                    const v = e.target.value;
                    setStageEnd(v);
                    if (v) saveStage(stageStart, v);
                  }}
                  onBlur={() => saveStage(stageStart, stageEnd)}
                  style={{
                    backgroundColor: GREEN,
                    border: "none",
                    color: "#000",
                    fontSize: "13px",
                    outline: "none",
                    width: "100%",
                  }}
                  className="h-8 px-2 rounded cursor-pointer disabled:opacity-50"
                />
              ) : (
                <span className="text-[13px]">{stageEnd || "—"}</span>
              )}
            </td>
            {/* Workflow checkboxes */}
            {workflows.map((wf) => (
              <td
                key={wf.workflow_seq}
                className="border px-4 py-3 text-center"
                style={{ borderColor: BORDER }}
              >
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[16px] font-semibold">
                    {wf.is_completed ? "x" : ""}
                  </span>
                  {editable && (
                    <input
                      type="checkbox"
                      checked={wf.is_completed}
                      onChange={() =>
                        onToggle(wf.workflow_seq, wf.is_completed)
                      }
                      className="h-4 w-4 rounded border-border"
                    />
                  )}
                </div>
              </td>
            ))}
          </tr>
          {/* Per-workflow date row */}
          <tr>
            <td
              className="border px-3 py-2 text-[11px] font-semibold text-muted-foreground"
              style={{ borderColor: BORDER }}
            >
              Dates
            </td>
            <td
              className="border px-3 py-2 text-[11px] text-muted-foreground"
              style={{ borderColor: BORDER }}
            >
              per workflow →
            </td>
            <td className="border px-3 py-2" style={{ borderColor: BORDER }} />
            {workflows.map((wf) => (
              <WorkflowDateCell
                key={wf.workflow_seq}
                workflow={wf}
                editable={editable}
                onSave={(s, e) => onUpdateWorkflowDates(wf.workflow_seq, s, e)}
                borderColor={BORDER}
              />
            ))}
          </tr>
        </tbody>
      </table>
      {savingStage && (
        <div className="px-4 py-1 text-[11px] text-muted-foreground animate-pulse">
          Saving stage dates…
        </div>
      )}
    </div>
  );
}

function WorkflowDateCell({
  workflow,
  editable,
  onSave,
  borderColor,
}: {
  workflow: ApiDOIWorkflow;
  editable: boolean;
  onSave: (s: string, e: string) => Promise<void>;
  borderColor: string;
}) {
  const [localStart, setLocalStart] = useState(fmtDate(workflow.start_date));
  const [localEnd, setLocalEnd] = useState(fmtDate(workflow.end_date));
  const [saving, setSaving] = useState(false);

  // Sync when workflow data changes (e.g. after parent reload)
  useEffect(() => {
    setLocalStart(fmtDate(workflow.start_date));
    setLocalEnd(fmtDate(workflow.end_date));
  }, [workflow.start_date, workflow.end_date]);

  const save = async (s: string, e: string) => {
    setSaving(true);
    try {
      await onSave(s, e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <td className="border px-3 py-2" style={{ borderColor }}>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1">
          <span className="text-[10px] font-medium text-muted-foreground w-7 shrink-0">
            Start
          </span>
          <input
            type="date"
            value={localStart}
            disabled={!editable || saving}
            onChange={(e) => {
              const v = e.target.value;
              setLocalStart(v);
              if (localEnd && v > localEnd) setLocalEnd("");
              if (v) save(v, localEnd);
            }}
            onBlur={() => save(localStart, localEnd)}
            className="h-6 w-full rounded border border-border bg-white px-1 text-[11px] outline-none focus:border-ring disabled:opacity-40 disabled:cursor-not-allowed"
          />
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[10px] font-medium text-muted-foreground w-7 shrink-0">
            End
          </span>
          <input
            type="date"
            value={localEnd}
            min={localStart || undefined}
            disabled={!editable || saving}
            onChange={(e) => {
              const v = e.target.value;
              setLocalEnd(v);
              if (v) save(localStart, v);
            }}
            onBlur={() => save(localStart, localEnd)}
            className="h-6 w-full rounded border border-border bg-white px-1 text-[11px] outline-none focus:border-ring disabled:opacity-40 disabled:cursor-not-allowed"
          />
        </div>
        {saving && (
          <span className="text-[9px] text-muted-foreground animate-pulse">
            saving…
          </span>
        )}
      </div>
    </td>
  );
}
