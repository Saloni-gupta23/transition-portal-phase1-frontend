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

/** Stage end = last workflow's end date */
export function deriveStageEnd(
  workflowDates:
    | Record<number, { startDate: string; endDate: string }>
    | undefined,
  workflowIds: number[]
): string {
  if (!workflowDates || workflowIds.length === 0) return "";
  return workflowDates[workflowIds[workflowIds.length - 1]]?.endDate ?? "";
}
