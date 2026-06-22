// components/create-transition/doi-planner/utils.ts

/** Stage start = first workflow's start date */
export function deriveStageStart(
  workflowDates:
    | Record<number, { startDate: string; endDate: string }>
    | undefined,
  workflowIds: number[]
): string {
  if (!workflowDates || workflowIds.length === 0) return "";
  return workflowDates[workflowIds[0]]?.startDate ?? "";
}

/** Stage end = latest end date across ALL workflows that have one set */
export function deriveStageEnd(
  workflowDates:
    | Record<number, { startDate: string; endDate: string }>
    | undefined,
  workflowIds: number[]
): string {
  if (!workflowDates || workflowIds.length === 0) return "";
  const endDates = workflowIds
    .map((id) => workflowDates[id]?.endDate)
    .filter(Boolean) as string[];
  if (endDates.length === 0) return "";
  return endDates.reduce((max, d) => (d > max ? d : max));
}

/**
 * DOI 4 special logic:
 * WF 1-3 share the same start/end dates.
 * WF 4 starts after WF 1-3 are complete.
 * WF 5 can start while WF 4 is still running, but ends after WF 4.
 */
export function getDoi4WorkflowConstraints(
  workflowDates:
    | Record<number, { startDate: string; endDate: string }>
    | undefined,
  workflowId: number
): { minStart: string; minEnd: string; maxEnd: string } {
  const wf = workflowDates ?? {};

  if (workflowId <= 3) {
    // WF 1-3: no dependency beyond stage start
    return { minStart: "", minEnd: "", maxEnd: "" };
  }

  if (workflowId === 4) {
    // WF 4 starts after WF 1-3 end
    const wf3End = wf[3]?.endDate ?? wf[2]?.endDate ?? wf[1]?.endDate ?? "";
    return { minStart: wf3End, minEnd: "", maxEnd: "" };
  }

  if (workflowId === 5) {
    // WF 5 can start while WF 4 is running (no minStart from WF 4 end)
    // but WF 5 end must be >= WF 4 end
    const wf4End = wf[4]?.endDate ?? "";
    const wf4Start = wf[4]?.startDate ?? "";
    return { minStart: wf4Start, minEnd: wf4End, maxEnd: "" };
  }

  if (workflowId === 6) {
    // WF 6 starts after WF 4 ends
    const wf5End = wf[5]?.endDate ?? "";
    return { minStart: wf5End, minEnd: "", maxEnd: "" };
  }

  if (workflowId === 7) {
    // WF 7 starts after WF 5 ends (stabilisation after hypercare)
    const wf6End = wf[6]?.endDate ?? "";
    return { minStart: wf6End, minEnd: "", maxEnd: "" };
  }

  return { minStart: "", minEnd: "", maxEnd: "" };
}

/** Check if a stage is "milestone completed" — all workflows have start+end+checked */
export function isStageMilestoneComplete(
  checked: Record<number, boolean> | undefined,
  workflowDates:
    | Record<number, { startDate: string; endDate: string }>
    | undefined,
  workflowIds: number[],
  allowNoEnd = false // DOI 5 has no end date
): boolean {
  if (!workflowIds.length) return false;
  return workflowIds.every((id) => {
    const isChecked = checked?.[id] ?? false;
    const hasStart = !!workflowDates?.[id]?.startDate;
    const hasEnd = allowNoEnd ? true : !!workflowDates?.[id]?.endDate;
    return isChecked && hasStart && hasEnd;
  });
}
