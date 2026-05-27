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
  // Return the latest (max) end date
  return endDates.reduce((max, d) => (d > max ? d : max));
}
