// components/create-transition/doi-planner/types.ts

export interface DOIStageDates {
  startDate: string;
  endDate: string;
  checked?: Record<number, boolean>;
  workflowDates?: Record<number, { startDate: string; endDate: string }>;
}

export type DOIPlan = Record<string, DOIStageDates>;
