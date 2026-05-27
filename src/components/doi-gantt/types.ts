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
  /** Renders bar with diagonal stripe pattern (e.g. Hypercare) */
  striped?: boolean;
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
