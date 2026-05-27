// components/create-transition/doi-planner/WorkflowRow.tsx

import { cn } from "@/lib/utils";

const DATE_CLS =
  "h-7 w-full rounded border border-border bg-card px-2 text-[11px] outline-none " +
  "focus:border-ring focus:ring-1 focus:ring-ring/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

interface WorkflowRowProps {
  workflow: { id: number; label: string };
  index: number;
  isFirst: boolean;
  isLast: boolean;
  checked: boolean;
  wfDates: { startDate: string; endDate: string };
  wfMinStart: string;
  projectEnd?: string;
  /** End date of the previous workflow in this stage — locks this row until filled */
  prevWorkflowEndDate: string | null;
  /** False when the previous DOI stage has no end date — locks the entire stage */
  stageUnlocked: boolean;
  onStartChange: (val: string) => void;
  onEndChange: (val: string) => void;
  onToggle: () => void;
}

export function WorkflowRow({
  workflow,
  index,
  isFirst,
  isLast,
  checked,
  wfDates,
  wfMinStart,
  projectEnd,
  prevWorkflowEndDate,
  stageUnlocked,
  onStartChange,
  onEndChange,
  onToggle,
}: WorkflowRowProps) {
  // Entire row is locked when:
  //   • the previous DOI stage has no end date (stageUnlocked = false), OR
  //   • this is not the first workflow and the previous workflow has no end date
  const rowLocked = !stageUnlocked || (index > 0 && !prevWorkflowEndDate);

  // Both dates must be filled before the Done checkbox is enabled
  const datesComplete = !!wfDates.startDate && !!wfDates.endDate;

  // Min start is whichever is latest — stage constraint or prev workflow end
  const effectiveMinStart =
    prevWorkflowEndDate && prevWorkflowEndDate > wfMinStart
      ? prevWorkflowEndDate
      : wfMinStart;

  return (
    <tr
      className={cn(
        "border-t border-border transition-colors",
        rowLocked
          ? "bg-muted/30 opacity-60"
          : checked
            ? "bg-rag-green/5"
            : "bg-card hover:bg-muted/20"
      )}
    >
      {/* S.No */}
      <td className="border-r border-border px-3 py-2.5 text-sm text-muted-foreground">
        {index + 1}
      </td>

      {/* Workflow label */}
      <td className="border-r border-border px-3 py-2.5">
        <span
          className={cn(
            "text-sm leading-relaxed",
            checked
              ? "text-muted-foreground line-through"
              : rowLocked
                ? "text-muted-foreground/60"
                : "text-foreground"
          )}
        >
          {workflow.label}
        </span>
        {(isFirst || isLast) && (
          <span className="ml-2 text-[10px] text-muted-foreground/50 italic">
            {isFirst && isLast
              ? "→ stage start & end"
              : isFirst
                ? "→ stage start"
                : "→ stage end"}
          </span>
        )}
        {/* Lock hint */}
        {rowLocked && (
          <span className="ml-2 text-[10px] text-muted-foreground/50 italic">
            {!stageUnlocked
              ? "· complete previous DOI stage first"
              : "· set previous workflow end date first"}
          </span>
        )}
      </td>

      {/* Start date */}
      <td className="border-r border-border px-3 py-2">
        <input
          type="date"
          value={wfDates.startDate}
          min={effectiveMinStart || undefined}
          max={projectEnd}
          disabled={rowLocked}
          onChange={(e) => onStartChange(e.target.value)}
          className={DATE_CLS}
        />
        {effectiveMinStart && isFirst && !rowLocked && (
          <div className="mt-0.5 text-[9px] text-muted-foreground/60">
            min: {effectiveMinStart}
          </div>
        )}
      </td>

      {/* End date */}
      <td className="border-r border-border px-3 py-2">
        <input
          type="date"
          value={wfDates.endDate}
          min={wfDates.startDate || effectiveMinStart || undefined}
          max={projectEnd}
          disabled={rowLocked || !wfDates.startDate}
          onChange={(e) => onEndChange(e.target.value)}
          className={DATE_CLS}
        />
      </td>

      {/* Done checkbox — disabled until both dates are set */}
      <td className="px-3 py-2 text-center">
        <div className="flex items-center justify-center">
          <button
            type="button"
            disabled={rowLocked || !datesComplete}
            onClick={onToggle}
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded border-2 transition-all",
              checked
                ? "border-rag-green bg-rag-green text-white"
                : rowLocked || !datesComplete
                  ? "border-border bg-card opacity-40 cursor-not-allowed"
                  : "border-border bg-card hover:border-brand"
            )}
          >
            {checked && (
              <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none">
                <path
                  d="M2 6l3 3 5-5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        </div>
      </td>
    </tr>
  );
}
