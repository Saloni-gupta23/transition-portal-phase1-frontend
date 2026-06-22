// components/create-transition/doi-planner/WorkflowRow.tsx
import { cn } from "@/lib/utils";

const DATE_CLS =
  "h-7 w-full rounded border border-border bg-card px-2 text-[11px] outline-none " +
  "focus:border-ring focus:ring-1 focus:ring-ring/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

const blockKeyboard = (e: React.KeyboardEvent) => e.preventDefault();

interface WorkflowRowProps {
  workflow: { id: number; label: string };
  index: number;
  isFirst: boolean;
  isLast: boolean;
  checked: boolean;
  wfDates: { startDate: string; endDate: string };
  /** Minimum allowed start date for this workflow (stage-level constraint) */
  wfMinStart: string;
  /** Maximum allowed start date for this workflow (optional upper bound) */
  wfMaxStart?: string;
  /** Minimum allowed end date for this workflow (optional) */
  wfMinEnd?: string;
  /** Hide end date entirely (DOI 5 — monitoring stage, no end date) */
  noEndDate?: boolean;
  /** If true, this workflow's start date is locked to wf1StartDate (DOI 4 WF 1-3 share dates) */
  sharedStartDate?: string;
  /** If true, this workflow's end date is locked to sharedEndDate (DOI 4 WF 1-3 share dates) */
  sharedEndDate?: string;
  projectEnd?: string;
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
  wfMaxStart,
  wfMinEnd,
  noEndDate = false,
  sharedStartDate,
  sharedEndDate,
  projectEnd,
  stageUnlocked,
  onStartChange,
  onEndChange,
  onToggle,
}: WorkflowRowProps) {
  const rowLocked = !stageUnlocked;
  const datesComplete = noEndDate
    ? !!wfDates.startDate
    : !!wfDates.startDate && !!wfDates.endDate;

  // DOI 4 WF 1-3: dates are shared/synced — show them read-only if a shared value is imposed
  const startIsShared =
    sharedStartDate !== undefined && sharedStartDate !== null;
  const endIsShared = sharedEndDate !== undefined && sharedEndDate !== null;

  const displayStart = startIsShared ? sharedStartDate : wfDates.startDate;
  const displayEnd = endIsShared ? sharedEndDate : wfDates.endDate;

  const effectiveMinEnd = wfMinEnd || displayStart || wfMinStart || undefined;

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
      </td>

      {/* Start date */}
      <td className="border-r border-border px-3 py-2">
        {startIsShared ? (
          // Shared date — read-only display (synced from WF 1)
          <div
            className={cn(
              "h-7 w-full rounded border border-border bg-muted/40 px-2 flex items-center text-[11px] select-none",
              rowLocked && "opacity-40"
            )}
          >
            {displayStart || (
              <span className="text-muted-foreground/50 italic">synced</span>
            )}
          </div>
        ) : (
          <input
            type="date"
            value={displayStart}
            min={wfMinStart || undefined}
            max={wfMaxStart || undefined}
            disabled={rowLocked}
            onKeyDown={blockKeyboard}
            onChange={(e) => onStartChange(e.target.value)}
            className={DATE_CLS}
          />
        )}
      </td>

      {/* End date */}
      <td className="border-r border-border px-3 py-2">
        {noEndDate ? (
          // DOI 5 — no end date, monitoring continues indefinitely
          <div className="h-7 w-full rounded border border-border bg-muted/40 px-2 flex items-center text-[11px] text-muted-foreground/60 italic select-none">
            Ongoing
          </div>
        ) : endIsShared ? (
          // Shared end date — read-only display (synced from WF 1)
          <div
            className={cn(
              "h-7 w-full rounded border border-border bg-muted/40 px-2 flex items-center text-[11px] select-none",
              rowLocked && "opacity-40"
            )}
          >
            {displayEnd || (
              <span className="text-muted-foreground/50 italic">synced</span>
            )}
          </div>
        ) : (
          <input
            type="date"
            value={displayEnd}
            min={effectiveMinEnd}
            max={projectEnd || undefined}
            disabled={rowLocked || (!startIsShared && !displayStart)}
            onKeyDown={blockKeyboard}
            onChange={(e) => onEndChange(e.target.value)}
            className={DATE_CLS}
          />
        )}
      </td>

      {/* Done checkbox */}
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
