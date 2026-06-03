// components/doi-gantt/types.ts
import type { DOI_STAGES } from "@/data/doiData";
import type { StatusDotKey } from "./constants";

export interface GanttBar {
  startKey: number;
  endKey: number;
}

export interface GanttRow {
  stageDef: (typeof DOI_STAGES)[0];
  label: string;
  bar: GanttBar | null;
  color: string;
  statusDot: StatusDotKey;
  striped?: boolean;
  /** Precise start date string (YYYY-MM-DD) for date-accurate bar + tooltip */
  barStartDate: string | null;
  /** Precise end date string (YYYY-MM-DD) for date-accurate bar + tooltip */
  barEndDate: string | null;
  /** milestone_type from DB */
  milestoneType: "milestone" | "golive" | "monitoring" | null;
  /** Called when user sets/clears milestone */
  onSetMilestone?: (type: "milestone" | "golive" | "monitoring" | null) => void;
}

export interface GanttCol {
  year: number;
  month: number;
  key: number;
}

export interface GroupedStage {
  stageDef: (typeof DOI_STAGES)[0];
  rows: GanttRow[];
}
