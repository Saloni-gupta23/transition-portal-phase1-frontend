// components/doi-gantt/constants.ts
export const BRANDTEAL = "#34a8b2";
export const COLORDONE = "#16a34a";
export const COLORPROGRESS = "#eab308";
export const COLORATRISK = "#f97316";
export const COLORBLOCKED = "#ef4444";
export const COLOREMPTY = "#e5e7eb";

export const STATUS_COLORS = {
  blocked: {
    bg: "#ef4444",
    border: "#dc2626",
    label: "Delivery not achievable und external/mgmt. support required",
  },
  progress: { bg: "#eab308", border: "#ca8a04", label: "Deliver under risk" },
  done: { bg: "#16a34a", border: "#15803d", label: "On track" },
  empty: { bg: "white", border: "#9ca3af", label: "Not started" },
  golive: { bg: "#000000", border: "#000000", label: "Go live" },
  milestone: { bg: "#005f68", border: "#005f68", label: "Milestone completed" },
} as const;

export type StatusDotKey = keyof typeof STATUS_COLORS;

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

// DOI-4 Execution workflows:
//   seq 1 → Recruitment completed
//   seq 2 → Training material, IT systems and workspace prepared
//   seq 3 → Process & documentation packages finalised
//   seq 4 → Onboarding / knowledge transfer sessions completed
//   seq 5 → Cut-over completed and signed off by HQ stakeholder
//   seq 6 → Hypercare period concluded without P1 incidents
//   seq 7 → Stabilisation confirmed by both SSC and HQ leads

export const EXECUTION_GANTT_ROWS: Array<{
  label: string;
  seqs: number[];
  striped?: boolean;
}> = [
  { label: "Recruiting", seqs: [1] },
  { label: "Preparation of training material, IT & space", seqs: [2] },
  { label: "Preparation of process documentation", seqs: [3] },
  { label: "Onboarding / Training / KT / Cut-over", seqs: [4, 5] },
  { label: "Hypercare / Stabilization / KPI", seqs: [6, 7] },
];

export const SUMMARY_KEYS = new Set([
  "strategic-planning",
  "budget",
  "operative-planning",
]);
