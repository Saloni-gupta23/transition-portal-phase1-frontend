// components/doi-gantt/constants.ts

export const BRANDTEAL = "#34a8b2";
export const COLORDONE = "#16a34a";
export const COLORPROGRESS = "#eab308";
export const COLOREMPTY = "#e5e7eb";

export const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mai",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dez",
] as const;

/** Execution stage workflows are grouped into these Gantt rows */
export const EXECUTION_GANTT_ROWS: Array<{ label: string; seqs: number[] }> = [
  { label: "Recruiting", seqs: [1] },
  { label: "Preparation of training material, IT & space", seqs: [2] },
  { label: "Preparation of process documentation", seqs: [3] },
  { label: "Onboarding / Training / KT / Cut-over", seqs: [4, 5] },
  { label: "Hypercare / Stabilization", seqs: [6, 7] },
];

/** Stages that render as a single summary row (not exploded per workflow) */
export const SUMMARY_KEYS = new Set([
  "strategic-planning",
  "budget",
  "operative-planning",
]);
