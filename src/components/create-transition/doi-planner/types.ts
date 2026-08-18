// components/create-transition/doi-planner/types.ts

import type { RagValue } from "@/components/projects/RagColorPopup";

export interface DOIStageDates {
  startDate: string;
  endDate: string;
  checked?: Record<number, boolean>;
  workflowDates?: Record<number, { startDate: string; endDate: string }>;
  /** DOI status (doi_stages.badge_color) — mirrored to the Gantt STATUS column */
  badgeColor?: RagValue;
}

export type DOIPlan = Record<string, DOIStageDates>;
