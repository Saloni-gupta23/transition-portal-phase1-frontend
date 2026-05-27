// components/doi/doi-stage-matrix/types.ts

export interface WorkflowDraft {
  start_date: string;
  end_date: string;
  is_completed: boolean;
}

export interface StageDraft {
  start_date: string;
  end_date: string;
  workflows: Record<number, WorkflowDraft>; // keyed by workflow_seq
}

export const GREEN = "#08b34b";
export const BLUE = "#dbe9f8";
export const BORDER = "#1f2937";

export const DATE_INPUT_CLS =
  "h-8 w-full rounded border border-border bg-white px-2 text-[11px] outline-none " +
  "focus:border-ring disabled:opacity-40 disabled:cursor-not-allowed";

export const STAGE_DATE_STYLE: React.CSSProperties = {
  backgroundColor: GREEN,
  border: "none",
  color: "#000",
  fontSize: "13px",
  outline: "none",
  width: "100%",
};
