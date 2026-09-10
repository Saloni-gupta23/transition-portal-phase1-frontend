// components/doi/DOIStageMatrix.tsx

import { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "sonner";
import { DOI_STAGES } from "@/data/doiData";
import type { ApiDOIStage } from "@/services/doiService";
import { MatrixTable } from "../doi-stage-matrix/MatrixTable";
import { ActionBar } from "../doi-stage-matrix/ActionBar";
import { buildInitialDraft, isDraftComplete } from "../doi-stage-matrix/utils";
import type { WorkflowDraft } from "../doi-stage-matrix/types";
import { isEndBeforeStart } from "@/lib/dateRange";

/** Stable identity for the empty case. */
const EMPTY_WORKFLOWS: ApiDOIStage["workflows"] = [];

interface DOIStageMatrixProps {
  stageKey: string;
  apiStage: ApiDOIStage | undefined;
  editable: boolean;
  prevStageEnd?: string;
  nextStageStart?: string;
  /** Awaited — a rejected toggle must fail the save, not vanish. */
  onToggle: (seq: number, current: boolean) => Promise<void> | void;
  onUpdateStageDates: (start: string, end: string) => Promise<void>;
  onUpdateWorkflowDates: (
    seq: number,
    start: string,
    end: string,
  ) => Promise<void>;
  /**
   * Submits the stage: closes it and advances the transition's current DOI.
   * Without it "Mark Complete" is just a second Save button.
   */
  onSubmitStage?: () => Promise<void>;
  /** Called once after a save or submit lands, to refresh server state. */
  onPersisted?: () => Promise<void> | void;
}

export function DOIStageMatrix({
  stageKey,
  apiStage,
  editable,
  prevStageEnd,
  nextStageStart,
  onToggle,
  onUpdateStageDates,
  onUpdateWorkflowDates,
  onSubmitStage,
  onPersisted,
}: DOIStageMatrixProps) {
  const stage = DOI_STAGES.find((s) => s.key === stageKey);
  // Memoised: `apiStage?.workflows ?? []` produced a new array identity on
  // every render whenever apiStage was undefined, which invalidated the
  // useCallback that depends on it each time.
  const workflows = useMemo(
    () => apiStage?.workflows ?? EMPTY_WORKFLOWS,
    [apiStage?.workflows],
  );

  // ── Draft state ───────────────────────────────────────────────────────────
  const [draft, setDraft] = useState(() => buildInitialDraft(apiStage));
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [savedAnim, setSavedAnim] = useState(false);

  // Re-seed when a different stage is opened
  useEffect(() => {
    setDraft(buildInitialDraft(apiStage));
  }, [apiStage?.id, stageKey]);

  // ── Draft mutators ────────────────────────────────────────────────────────
  const setStageStart = (v: string) =>
    setDraft((d) => ({
      ...d,
      start_date: v,
      end_date: d.end_date && v > d.end_date ? "" : d.end_date,
    }));

  const setStageEnd = (v: string) => setDraft((d) => ({ ...d, end_date: v }));

  // ── Date validation ───────────────────────────────────────────────────────
  // Every one of these PATCHes is rejected by the API with "end_date cannot be
  // before start_date", and the failure used to reach only the console.
  const dateError = useMemo(() => {
    if (isEndBeforeStart(draft.start_date, draft.end_date)) {
      return "The stage end date is before its start date.";
    }
    const bad = workflows.filter((wf) => {
      const wfd = draft.workflows[wf.workflow_seq];
      return wfd && isEndBeforeStart(wfd.start_date, wfd.end_date);
    });
    if (bad.length === 1) {
      return `"${bad[0].workflow_label}" has an end date before its start date.`;
    }
    if (bad.length > 1) {
      return `${bad.length} workflows have an end date before their start date.`;
    }
    return "";
  }, [draft, workflows]);

  const setWfField = (
    seq: number,
    field: keyof WorkflowDraft,
    val: string | boolean,
  ) =>
    setDraft((d) => ({
      ...d,
      workflows: {
        ...d.workflows,
        [seq]: { ...d.workflows[seq], [field]: val },
      },
    }));

  // ── Persist ───────────────────────────────────────────────────────────────
  // Every write is awaited, including the toggle. It used to be fire-and-forget,
  // so a rejected toggle escaped this function as an unhandled rejection and the
  // caller flashed "Saved!" over a failed write.
  const persistDraft = useCallback(async () => {
    await onUpdateStageDates(draft.start_date, draft.end_date);
    for (const wf of workflows) {
      const wfd = draft.workflows[wf.workflow_seq];
      if (!wfd) continue;
      await onUpdateWorkflowDates(
        wf.workflow_seq,
        wfd.start_date,
        wfd.end_date,
      );
      if (wfd.is_completed !== wf.is_completed) {
        await onToggle(wf.workflow_seq, wf.is_completed);
      }
    }
  }, [draft, workflows, onUpdateStageDates, onUpdateWorkflowDates, onToggle]);

  const flashSaved = () => {
    setSavedAnim(true);
    setTimeout(() => setSavedAnim(false), 2000);
  };

  /** A save that failed reaches the user, not just the console. */
  const reportFailure = (title: string, e: unknown) => {
    console.error(title, e);
    toast.error(title, {
      description:
        e instanceof Error ? e.message : "Please try again in a moment.",
    });
  };

  const handleSave = async () => {
    if (dateError) {
      toast.warning(dateError, { id: "doi-stage-dates" });
      return;
    }
    setSaving(true);
    try {
      await persistDraft();
      flashSaved();
      await onPersisted?.();
    } catch (e) {
      reportFailure("Could not save this stage", e);
    } finally {
      setSaving(false);
    }
  };

  /**
   * Saves the draft, then submits the stage.
   *
   * This used to be a byte-for-byte copy of handleSave — it persisted the draft
   * and stopped, so no stage was ever submitted and `transitions.current_doi`
   * never left 1. The save has to land first: the API refuses to submit a stage
   * that still has open workflows, and the ticks the user just made are only in
   * the local draft until persistDraft runs.
   */
  const handleMarkComplete = async () => {
    if (dateError) {
      toast.warning(dateError, { id: "doi-stage-dates" });
      return;
    }
    setCompleting(true);
    try {
      await persistDraft();
      if (onSubmitStage) {
        await onSubmitStage();
        // No claim about advancing here: the API moves the transition on only
        // when the stage being submitted is the current DOI and is below 5.
        toast.success(`DOI ${stage?.stage} submitted`);
      } else {
        flashSaved();
      }
      await onPersisted?.();
    } catch (e) {
      reportFailure("Could not mark this stage complete", e);
    } finally {
      setCompleting(false);
    }
  };

  if (!stage) return null;

  const isSubmitted = !!apiStage?.is_submitted;

  return (
    <div className="space-y-4">
      <MatrixTable
        stageNo={stage.stage}
        workflows={workflows}
        draft={draft}
        editable={editable}
        prevStageEnd={prevStageEnd}
        nextStageStart={nextStageStart}
        onStageStartChange={setStageStart}
        onStageEndChange={setStageEnd}
        onWfField={setWfField}
      />

      {editable && (
        <ActionBar
          saving={saving}
          completing={completing}
          savedAnim={savedAnim}
          canMarkComplete={isDraftComplete(draft)}
          isSubmitted={isSubmitted}
          error={dateError}
          onSave={handleSave}
          onMarkComplete={handleMarkComplete}
        />
      )}

      {!editable && (
        <p className="text-center text-xs text-muted-foreground">
          You do not have permission to edit this stage.
        </p>
      )}
    </div>
  );
}
