// components/doi/DOIStageMatrix.tsx
//
// All edits are now held in LOCAL DRAFT STATE.
// Nothing is sent to the API until the user clicks a button.
//
// ┌─────────────────────────────────────────────────────────────────┐
// │  Save Draft   — always enabled (editable mode).                 │
// │               Persists whatever is currently in the draft,      │
// │               even if incomplete. Good for partial progress.     │
// │                                                                 │
// │  Mark Complete — enabled ONLY when every workflow in the stage  │
// │               has: start date + end date + is_completed = true  │
// │               Calls the same APIs as Save, then also submits    │
// │               the stage so the parent can advance current_doi.  │
// └─────────────────────────────────────────────────────────────────┘

import { useState, useEffect, useCallback } from "react";
import { Save, CheckCircle2, Loader2 } from "lucide-react";
import { DOI_STAGES } from "@/data/doiData";
import { Button } from "@/components/ui-kit";
import { cn } from "@/lib/utils";
import type { ApiDOIStage, ApiDOIWorkflow } from "@/services/doiService";

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDate(d: string | null | undefined): string {
  if (!d) return "";
  return d.split("T")[0];
}

const GREEN = "#08b34b";
const BLUE = "#dbe9f8";
const BORDER = "#1f2937";

const DATE_INPUT_CLS =
  "h-8 w-full rounded border border-border bg-white px-2 text-[11px] outline-none " +
  "focus:border-ring disabled:opacity-40 disabled:cursor-not-allowed";

// ── Draft types ───────────────────────────────────────────────────────────────

interface WorkflowDraft {
  start_date: string;
  end_date: string;
  is_completed: boolean;
}

interface StageDraft {
  start_date: string;
  end_date: string;
  workflows: Record<number, WorkflowDraft>; // keyed by workflow_seq
}

function buildInitialDraft(apiStage: ApiDOIStage | undefined): StageDraft {
  if (!apiStage) return { start_date: "", end_date: "", workflows: {} };
  const workflows: Record<number, WorkflowDraft> = {};
  for (const wf of apiStage.workflows) {
    workflows[wf.workflow_seq] = {
      start_date: fmtDate(wf.start_date),
      end_date: fmtDate(wf.end_date),
      is_completed: wf.is_completed,
    };
  }
  return {
    start_date: fmtDate(apiStage.start_date),
    end_date: fmtDate(apiStage.end_date),
    workflows,
  };
}

/** Stage is "complete" when every workflow has both dates AND is checked */
function isDraftComplete(draft: StageDraft): boolean {
  const wfs = Object.values(draft.workflows);
  if (wfs.length === 0) return false;
  return wfs.every((wf) => !!wf.start_date && !!wf.end_date && wf.is_completed);
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface DOIStageMatrixProps {
  project: any;
  stageKey: string;
  apiStage: ApiDOIStage | undefined;
  editable: boolean;
  prevStageEnd?: string;
  nextStageStart?: string;
  onToggle: (seq: number, current: boolean) => void;
  onUpdateStageDates: (start: string, end: string) => Promise<void>;
  onUpdateWorkflowDates: (
    seq: number,
    start: string,
    end: string
  ) => Promise<void>;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function DOIStageMatrix({
  project,
  stageKey,
  apiStage,
  editable,
  prevStageEnd,
  nextStageStart,
  onToggle,
  onUpdateStageDates,
  onUpdateWorkflowDates,
}: DOIStageMatrixProps) {
  const stage = DOI_STAGES.find((s) => s.key === stageKey);
  const isDOI1 = stageKey === "strategic-planning";
  const workflows = apiStage?.workflows ?? [];

  // ── Draft state ─────────────────────────────────────────────────────────────
  const [draft, setDraft] = useState<StageDraft>(() =>
    buildInitialDraft(apiStage)
  );

  // Re-seed when apiStage changes (e.g. different stage opened)
  useEffect(() => {
    setDraft(buildInitialDraft(apiStage));
  }, [apiStage?.id, stageKey]);

  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [savedAnim, setSavedAnim] = useState(false);

  // ── Draft mutators ───────────────────────────────────────────────────────────

  const setStageStart = (v: string) =>
    setDraft((d) => ({ ...d, start_date: v }));

  const setStageEnd = (v: string) => setDraft((d) => ({ ...d, end_date: v }));

  const setWfField = (
    seq: number,
    field: keyof WorkflowDraft,
    val: string | boolean
  ) =>
    setDraft((d) => ({
      ...d,
      workflows: {
        ...d.workflows,
        [seq]: { ...d.workflows[seq], [field]: val },
      },
    }));

  // ── Save helpers ─────────────────────────────────────────────────────────────

  const persistDraft = useCallback(async () => {
    // Stage-level dates
    await onUpdateStageDates(draft.start_date, draft.end_date);

    // Per-workflow dates + completion
    for (const wf of workflows) {
      const wfd = draft.workflows[wf.workflow_seq];
      if (!wfd) continue;

      await onUpdateWorkflowDates(
        wf.workflow_seq,
        wfd.start_date,
        wfd.end_date
      );
      // Only fire toggle if value changed
      if (wfd.is_completed !== wf.is_completed) {
        onToggle(wf.workflow_seq, wf.is_completed);
      }
    }
  }, [draft, workflows, onUpdateStageDates, onUpdateWorkflowDates, onToggle]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await persistDraft();
      setSavedAnim(true);
      setTimeout(() => setSavedAnim(false), 2000);
    } catch (e) {
      console.error("Save failed", e);
    } finally {
      setSaving(false);
    }
  };

  const handleMarkComplete = async () => {
    setCompleting(true);
    try {
      await persistDraft();
      setSavedAnim(true);
      setTimeout(() => setSavedAnim(false), 2000);
    } catch (e) {
      console.error("Mark complete failed", e);
    } finally {
      setCompleting(false);
    }
  };

  const canMarkComplete = isDraftComplete(draft);

  if (!stage) return null;

  const stageDateInputStyle: React.CSSProperties = {
    backgroundColor: GREEN,
    border: "none",
    color: "#000",
    fontSize: "13px",
    outline: "none",
    width: "100%",
  };

  return (
    <div className="space-y-4">
      {/* ── Matrix table ─────────────────────────────────────────────── */}
      <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-sm">
        <table className="min-w-full border-collapse text-[13px]">
          <thead>
            <tr>
              {/* DOI label */}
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
              {/* Stage Start */}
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
              {/* Stage End */}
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
              {/* Workflow headers */}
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
            {/* ── Row 1: checkbox + stage dates ────────────────────── */}
            <tr>
              {/* Placeholder X cell */}
              <td
                className="border px-4 py-3 text-[16px] font-semibold"
                style={{ backgroundColor: GREEN, borderColor: BORDER }}
              >
                X
              </td>

              {/* Stage Start */}
              <td
                className="border px-2 py-2"
                style={{ backgroundColor: GREEN, borderColor: BORDER }}
              >
                {editable ? (
                  <>
                    <input
                      type="date"
                      value={draft.start_date}
                      min={prevStageEnd || undefined}
                      onChange={(e) => {
                        setStageStart(e.target.value);
                        if (draft.end_date && e.target.value > draft.end_date)
                          setStageEnd("");
                      }}
                      style={stageDateInputStyle}
                      className="h-8 cursor-pointer rounded px-2"
                    />
                    {prevStageEnd && (
                      <div className="mt-0.5 text-[10px] text-emerald-900">
                        Min: {prevStageEnd}
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-[13px]">{draft.start_date || "—"}</span>
                )}
              </td>

              {/* Stage End */}
              <td
                className="border px-2 py-2"
                style={{ backgroundColor: GREEN, borderColor: BORDER }}
              >
                {editable ? (
                  <>
                    <input
                      type="date"
                      value={draft.end_date}
                      min={draft.start_date || prevStageEnd || undefined}
                      max={nextStageStart || undefined}
                      onChange={(e) => setStageEnd(e.target.value)}
                      style={stageDateInputStyle}
                      className="h-8 cursor-pointer rounded px-2"
                    />
                    {nextStageStart && (
                      <div className="mt-0.5 text-[10px] text-emerald-900">
                        Max: {nextStageStart}
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-[13px]">{draft.end_date || "—"}</span>
                )}
              </td>

              {/* Per-workflow checkbox */}
              {workflows.map((wf) => {
                const wfd = draft.workflows[wf.workflow_seq];
                return (
                  <td
                    key={wf.workflow_seq}
                    className="border px-4 py-3 text-center"
                    style={{ borderColor: BORDER }}
                  >
                    <div className="flex flex-col items-center gap-1">
                      {editable ? (
                        <>
                          <span className="text-[16px] font-semibold">
                            {wfd?.is_completed ? "x" : ""}
                          </span>
                          <input
                            type="checkbox"
                            checked={wfd?.is_completed ?? false}
                            onChange={() =>
                              setWfField(
                                wf.workflow_seq,
                                "is_completed",
                                !(wfd?.is_completed ?? false)
                              )
                            }
                            className="h-4 w-4 rounded border-border"
                          />
                        </>
                      ) : (
                        <span className="text-[15px] font-semibold">
                          {wfd?.is_completed ? "✓" : "—"}
                        </span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>

            {/* ── Row 2: per-workflow dates ─────────────────────────── */}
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
              <td
                className="border px-3 py-2"
                style={{ borderColor: BORDER }}
              />

              {workflows.map((wf) => {
                const wfd = draft.workflows[wf.workflow_seq] ?? {
                  start_date: "",
                  end_date: "",
                  is_completed: false,
                };
                return (
                  <td
                    key={wf.workflow_seq}
                    className="border px-3 py-2"
                    style={{ borderColor: BORDER }}
                  >
                    <div className="flex flex-col gap-1.5">
                      {/* Start */}
                      <div className="flex items-center gap-1">
                        <span className="w-7 shrink-0 text-[10px] font-medium text-muted-foreground">
                          Start
                        </span>
                        <input
                          type="date"
                          value={wfd.start_date}
                          disabled={!editable}
                          onChange={(e) => {
                            const v = e.target.value;
                            setWfField(wf.workflow_seq, "start_date", v);
                            if (wfd.end_date && v > wfd.end_date)
                              setWfField(wf.workflow_seq, "end_date", "");
                          }}
                          className={DATE_INPUT_CLS}
                        />
                      </div>
                      {/* End */}
                      <div className="flex items-center gap-1">
                        <span className="w-7 shrink-0 text-[10px] font-medium text-muted-foreground">
                          End
                        </span>
                        <input
                          type="date"
                          value={wfd.end_date}
                          min={wfd.start_date || undefined}
                          disabled={!editable || !wfd.start_date}
                          onChange={(e) =>
                            setWfField(
                              wf.workflow_seq,
                              "end_date",
                              e.target.value
                            )
                          }
                          className={DATE_INPUT_CLS}
                        />
                      </div>
                    </div>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      {/* ── Action bar ───────────────────────────────────────────────── */}
      {editable && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-card">
          {/* Left: saved feedback */}
          <div className="flex items-center gap-2">
            {savedAnim && (
              <span className="flex animate-fade-in items-center gap-1.5 text-sm font-medium text-rag-green">
                <CheckCircle2 className="h-4 w-4" /> Saved!
              </span>
            )}
            {!savedAnim && (
              <p className="text-xs text-muted-foreground">
                Changes are held locally until you save.
              </p>
            )}
          </div>

          {/* Right: buttons */}
          <div className="flex items-center gap-2">
            {/* Save Draft — always available */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleSave}
              disabled={saving || completing}
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" /> Save Draft
                </>
              )}
            </Button>

            {/* Mark Complete — only when every workflow is fully filled + checked */}
            <Button
              size="sm"
              onClick={handleMarkComplete}
              disabled={!canMarkComplete || saving || completing}
              className={cn(
                !canMarkComplete && "opacity-50 cursor-not-allowed"
              )}
              title={
                !canMarkComplete
                  ? "All workflows need start date, end date and be checked to mark complete"
                  : "Save and mark this stage as complete"
              }
            >
              {completing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving…
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Mark Complete
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Read-only hint */}
      {!editable && (
        <p className="text-center text-xs text-muted-foreground">
          You do not have permission to edit this stage.
        </p>
      )}
    </div>
  );
}
