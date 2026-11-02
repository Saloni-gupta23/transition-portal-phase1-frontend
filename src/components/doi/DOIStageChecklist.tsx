//components/doi/DOIStageChecklist.tsx

import { useState, useCallback, useEffect } from "react";
import { Card, CardHeader } from "@/components/ui-kit";
import { cn } from "@/lib/utils";
import { CheckCircle2 } from "lucide-react";
import type { ApiDOIWorkflow } from "@/services/doiService";
import { DateInput } from "@/components/DateInput";

interface WorkPackage {
  id: number;
  label: string;
  description: string;
}

interface DOIStageChecklistProps {
  workPackages: WorkPackage[];
  workflows: ApiDOIWorkflow[];
  editable: boolean;
  completionPct: number;
  checkedCount: number;
  totalItems: number;
  softColor: string;
  accentGradient: string;
  onToggle: (id: number) => void;
  onUpdateDates: (
    workflowSeq: number,
    startDate: string,
    endDate: string,
  ) => Promise<void>;
}

export function DOIStageChecklist({
  workPackages,
  workflows,
  editable,
  completionPct,
  checkedCount,
  totalItems,
  softColor,
  accentGradient,
  onToggle,
  onUpdateDates,
}: DOIStageChecklistProps) {
  return (
    <Card>
      <CardHeader
        title="Work Package Checklist"
        subtitle={`${checkedCount} of ${totalItems} items completed`}
        action={
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
              completionPct === 100
                ? "border-rag-green/30 bg-rag-green/10 text-emerald-700"
                : softColor,
            )}
          >
            {completionPct === 100
              ? "✓ All Complete"
              : `${completionPct}% Done`}
          </span>
        }
      />

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-border bg-surface">
              <th className="w-[60px] border-r border-border px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                S.No.
              </th>
              <th className="border-r border-border px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Workflow
              </th>
              <th className="w-[160px] border-r border-border px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Start Date
              </th>
              <th className="w-[160px] border-r border-border px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                End Date
              </th>
              <th className="w-[90px] px-4 py-3 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {workPackages.map((wp, index) => {
              const wf = workflows.find((w) => w.workflow_seq === wp.id);
              const checked = wf?.is_completed ?? false;
              return (
                <WorkflowRow
                  key={wp.id}
                  label={wp.label}
                  index={index}
                  checked={checked}
                  startDate={wf?.start_date ?? ""}
                  endDate={wf?.end_date ?? ""}
                  editable={editable}
                  onToggle={() => onToggle(wp.id)}
                  onUpdateDates={(s, e) => onUpdateDates(wp.id, s, e)}
                />
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Progress bar */}
      <div className="border-t border-border bg-surface px-5 py-3">
        <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
          <span>Stage completion</span>
          <span className="font-semibold">{completionPct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full bg-gradient-to-r transition-all duration-700",
              accentGradient,
            )}
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>
    </Card>
  );
}

function WorkflowRow({
  label,
  index,
  checked,
  startDate,
  endDate,
  editable,
  onToggle,
  onUpdateDates,
}: {
  label: string;
  index: number;
  checked: boolean;
  startDate: string;
  endDate: string;
  editable: boolean;
  onToggle: () => void;
  onUpdateDates: (s: string, e: string) => Promise<void>;
}) {
  const [localStart, setLocalStart] = useState(startDate);
  const [localEnd, setLocalEnd] = useState(endDate);
  const [saving, setSaving] = useState(false);

  // The row keeps its key across refreshes, so without this the inputs kept
  // showing pre-save values after the parent reloaded from the server.
  useEffect(() => {
    setLocalStart(startDate);
    setLocalEnd(endDate);
  }, [startDate, endDate]);

  const handleBlur = useCallback(
    async (s: string, e: string) => {
      // Only save if at least one date has changed
      if (s === startDate && e === endDate) return;
      setSaving(true);
      try {
        await onUpdateDates(s, e);
      } catch (err) {
        console.error("Date save failed", err);
      } finally {
        setSaving(false);
      }
    },
    [startDate, endDate, onUpdateDates],
  );

  return (
    <tr
      className={cn(
        "border-b border-border transition-colors",
        checked ? "bg-rag-green/5" : "bg-card hover:bg-muted/20",
      )}
    >
      {/* S.No. */}
      <td className="border-r border-border px-4 py-3 text-sm font-medium text-muted-foreground">
        {index + 1}
      </td>

      {/* Workflow label */}
      <td className="border-r border-border px-4 py-3">
        <span
          className={cn(
            "text-sm leading-relaxed",
            checked
              ? "text-muted-foreground line-through decoration-rag-green/50"
              : "text-foreground",
          )}
        >
          {label}
        </span>
      </td>

      {/* Start Date */}
      <td className="border-r border-border px-4 py-3">
        <DateInput
          value={localStart}
          disabled={!editable || saving}
          onChange={(e) => {
            setLocalStart(e.target.value);
            if (localEnd && e.target.value > localEnd) setLocalEnd("");
          }}
          onBlur={() => handleBlur(localStart, localEnd)}
          className={cn(
            "h-8 w-full rounded-md border border-border bg-card px-2 text-xs outline-none",
            "focus:border-ring focus:ring-2 focus:ring-ring/20 transition-colors",
            (!editable || saving) && "cursor-not-allowed opacity-50",
          )}
        />
      </td>

      {/* End Date */}
      <td className="border-r border-border px-4 py-3">
        <DateInput
          value={localEnd}
          min={localStart || undefined}
          disabled={!editable || !localStart || saving}
          onChange={(e) => setLocalEnd(e.target.value)}
          onBlur={() => handleBlur(localStart, localEnd)}
          className={cn(
            "h-8 w-full rounded-md border border-border bg-card px-2 text-xs outline-none",
            "focus:border-ring focus:ring-2 focus:ring-ring/20 transition-colors",
            (!editable || !localStart || saving) &&
              "cursor-not-allowed opacity-40",
          )}
        />
      </td>

      {/* Status checkbox */}
      <td className="px-4 py-3 text-center">
        <div className="flex items-center justify-center">
          <button
            type="button"
            disabled={!editable || (!checked && !(localStart && localEnd))}
            title={
              !checked && !(localStart && localEnd)
                ? "Fill in the start and end dates first"
                : undefined
            }
            onClick={onToggle}
            className={cn(
              "flex h-6 w-6 items-center justify-center rounded border-2 transition-all duration-150",
              checked
                ? "border-rag-green bg-rag-green text-white"
                : "border-border bg-card hover:border-brand",
              (!editable || (!checked && !(localStart && localEnd))) &&
                "cursor-not-allowed opacity-60",
            )}
          >
            {checked && (
              <svg className="h-3.5 w-3.5" viewBox="0 0 12 12" fill="none">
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
        {saving && (
          <div className="mt-1 text-[9px] text-muted-foreground animate-pulse">
            saving…
          </div>
        )}
      </td>
    </tr>
  );
}
