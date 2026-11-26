export const RUNNING_STATUS_OPTIONS = [
  "Yet to Start",
  "In Process",
  "Hold",
  "Cut Over",
  "Inactive",
  "Cancelled",
  "Hired",
  "Training",
  "Go-live Planned",
  "In Progress",
] as const;

export function getRunningStatusOptions(currentOptions: string[] = []) {
  return [...new Set([...currentOptions, ...RUNNING_STATUS_OPTIONS])];
}
