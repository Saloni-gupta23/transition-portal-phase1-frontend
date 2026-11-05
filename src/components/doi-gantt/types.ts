// components/doi-gantt/types.ts
import type { DOI_STAGES } from "@/data/doiData";
import type { RagStatus } from "./RagStatusCell";

export interface GanttBar {
  startKey: number;
  endKey: number;
}

export interface GanttRow {
  stageDef: (typeof DOI_STAGES)[0];
  label: string;
  bar: GanttBar | null;
  color: string;
  /** barStartDate and barEndDate are precise dates for tooltip + date-accurate bar */
  barStartDate: string | null;
  barEndDate: string | null;
  striped?: boolean;
  /** Manual RAG status stored in DB */
  ragStatus: RagStatus;
  /** Called when user sets/clears RAG status */
  onSetRagStatus?: (status: RagStatus) => void;
  /** milestone_type from DB */
  milestoneType: "milestone" | "golive" | "monitoring" | null;
  /** Go Live may be set here: DOI-5, and DOI-4's last work package only. */
  allowGoLive: boolean;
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
