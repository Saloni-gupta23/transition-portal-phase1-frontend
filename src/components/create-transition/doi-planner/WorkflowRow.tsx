import { cn } from "@/lib/utils";

const DATE_CLS =
  "h-7 w-full rounded border border-border bg-card px-2 text-[11px] outline-none " +
  "focus:border-ring focus:ring-1 focus:ring-ring/20 transition-colors";

const blockKeyboard = (e: React.KeyboardEvent) => e.preventDefault();

interface WorkflowRowProps {
  workflow: { id: number; label: string };
  index: number;
  checked: boolean;
  wfDates: { startDate: string; endDate: string };
  onStartChange: (val: string) => void;
  onEndChange: (val: string) => void;
  onToggle: () => void;
}

export function WorkflowRow({
  workflow,
  index,
  checked,
  wfDates,
  onStartChange,
  onEndChange,
  onToggle,
}: WorkflowRowProps) {
  const datesComplete = !!wfDates.startDate && !!wfDates.endDate;

  return (
    <tr
      className={cn(
        "border-t border-border transition-colors",
        checked ? "bg-rag-green/5" : "bg-card hover:bg-muted/20"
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
            checked ? "text-muted-foreground line-through" : "text-foreground"
          )}
        >
          {workflow.label}
        </span>
      </td>

      {/* Start date — fully open */}
      <td className="border-r border-border px-3 py-2">
        <input
          type="date"
          value={wfDates.startDate}
          onKeyDown={blockKeyboard}
          onChange={(e) => onStartChange(e.target.value)}
          className={DATE_CLS}
        />
      </td>

      {/* End date — fully open */}
      <td className="border-r border-border px-3 py-2">
        <input
          type="date"
          value={wfDates.endDate}
          onKeyDown={blockKeyboard}
          onChange={(e) => onEndChange(e.target.value)}
          className={DATE_CLS}
        />
      </td>

      {/* Done checkbox */}
      <td className="px-3 py-2 text-center">
        <div className="flex items-center justify-center">
          <button
            type="button"
            disabled={!datesComplete}
            onClick={onToggle}
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded border-2 transition-all",
              checked
                ? "border-rag-green bg-rag-green text-white"
                : !datesComplete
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
