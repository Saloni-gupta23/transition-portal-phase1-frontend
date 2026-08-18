// components/doi/doi-stage-matrix/utils.ts

import type { ApiDOIStage } from "@/services/doiService";
import type { StageDraft } from "./types";

export function fmtDate(d: string | null | undefined): string {
  if (!d) return "";
  return d.split("T")[0];
}

/** Seed draft state from the API stage data */
export function buildInitialDraft(
  apiStage: ApiDOIStage | undefined,
): StageDraft {
  if (!apiStage) return { start_date: "", end_date: "", workflows: {} };
  const workflows: StageDraft["workflows"] = {};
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

/**
 * Stage is "complete" when every workflow has:
 *   start_date + end_date + is_completed = true
 */
export function isDraftComplete(draft: StageDraft): boolean {
  const wfs = Object.values(draft.workflows);
  if (wfs.length === 0) return false;
  return wfs.every((wf) => !!wf.start_date && !!wf.end_date && wf.is_completed);
}
