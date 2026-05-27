// components/doi/DOIStageMatrix.tsx

import { useState, useEffect, useCallback } from "react";
import { DOI_STAGES } from "@/data/doiData";
import type { ApiDOIStage } from "@/services/doiService";
import { MatrixTable } from "../doi-stage-matrix/MatrixTable";
import { ActionBar } from "../doi-stage-matrix/ActionBar";
import { buildInitialDraft, isDraftComplete } from "../doi-stage-matrix/utils";
import type { WorkflowDraft } from "../doi-stage-matrix/types";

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
  const workflows = apiStage?.workflows ?? [];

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

  // ── Persist ───────────────────────────────────────────────────────────────
  const persistDraft = useCallback(async () => {
    await onUpdateStageDates(draft.start_date, draft.end_date);
    for (const wf of workflows) {
      const wfd = draft.workflows[wf.workflow_seq];
      if (!wfd) continue;
      await onUpdateWorkflowDates(
        wf.workflow_seq,
        wfd.start_date,
        wfd.end_date
      );
      if (wfd.is_completed !== wf.is_completed) {
        onToggle(wf.workflow_seq, wf.is_completed);
      }
    }
  }, [draft, workflows, onUpdateStageDates, onUpdateWorkflowDates, onToggle]);

  const flashSaved = () => {
    setSavedAnim(true);
    setTimeout(() => setSavedAnim(false), 2000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await persistDraft();
      flashSaved();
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
      flashSaved();
    } catch (e) {
      console.error("Mark complete failed", e);
    } finally {
      setCompleting(false);
    }
  };

  if (!stage) return null;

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
