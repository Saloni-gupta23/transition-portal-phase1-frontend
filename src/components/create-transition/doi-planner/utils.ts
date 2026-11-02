import { DOI_STAGES } from "@/data/doiData";
import { getStagePageData } from "@/data/doiStageData";
import { isEndBeforeStart } from "@/lib/dateRange";
import type { DOIPlan } from "./types";
import { formatDMY } from "@/lib/dateFormat";

/** Stage start = first workflow's start date */
export function deriveStageStart(
  workflowDates:
    | Record<number, { startDate: string; endDate: string }>
    | undefined,
  workflowIds: number[],
): string {
  if (!workflowDates || workflowIds.length === 0) return "";
  return workflowDates[workflowIds[0]]?.startDate ?? "";
}

/** Stage end = latest end date across ALL workflows that have one set */
export function deriveStageEnd(
  workflowDates:
    | Record<number, { startDate: string; endDate: string }>
    | undefined,
  workflowIds: number[],
): string {
  if (!workflowDates || workflowIds.length === 0) return "";
  const endDates = workflowIds
    .map((id) => workflowDates[id]?.endDate)
    .filter(Boolean) as string[];
  if (endDates.length === 0) return "";
  return endDates.reduce((max, d) => (d > max ? d : max));
}

export interface DOIDateError {
  stageKey: string;
  /** e.g. "DOI 2 — Design" */
  stageLabel: string;
  /** Absent for the stage-level (derived) range. */
  workflowLabel?: string;
  message: string;
}

/**
 * Every end-before-start problem in the plan, workflow rows first.
 *
 * The stage range is derived (start = first workflow's start, end = the latest
 * end across the stage), so a late first workflow can invert the stage range
 * even when every individual row is fine — the API rejects that with the same
 * "end_date cannot be before start_date" as an inverted row, so both are
 * reported here before anything is sent.
 */
export function validateDOIPlan(plan: DOIPlan): DOIDateError[] {
  const errors: DOIDateError[] = [];

  for (const stage of DOI_STAGES) {
    const dates = plan[stage.key];
    if (!dates) continue;

    const stageLabel = `DOI ${stage.stage} — ${stage.title}`;
    const workflows = getStagePageData(stage.key)?.workPackages ?? [];
    const workflowIds = workflows.map((w) => w.id);

    for (const workflow of workflows) {
      const wf = dates.workflowDates?.[workflow.id];
      if (!wf) continue;
      if (isEndBeforeStart(wf.startDate, wf.endDate)) {
        errors.push({
          stageKey: stage.key,
          stageLabel,
          workflowLabel: workflow.label,
          message: `End date (${formatDMY(wf.endDate)}) is before the start date (${formatDMY(wf.startDate)}).`,
        });
      }
    }

    const start = deriveStageStart(dates.workflowDates, workflowIds);
    const end = deriveStageEnd(dates.workflowDates, workflowIds);
    if (isEndBeforeStart(start, end)) {
      errors.push({
        stageKey: stage.key,
        stageLabel,
        message: `Stage end date (${formatDMY(end)}) is before the stage start date (${formatDMY(start)}). The stage starts on the first workflow's start date.`,
      });
    }
  }

  return errors;
}
