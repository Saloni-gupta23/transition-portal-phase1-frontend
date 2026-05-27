// components/doi-gantt/types.ts

import type { DOI_STAGES } from "@/data/doiData";

export interface GanttBar {
  startKey: number;
  endKey: number;
}

export interface GanttRow {
  stageDef: (typeof DOI_STAGES)[0];
  label: string;
  bar: GanttBar | null;
  color: string;
  statusDot: "done" | "progress" | "empty";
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
