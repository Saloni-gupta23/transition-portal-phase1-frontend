//components/doi/WorkflowDateCell.tsx

import { useState, useEffect, useRef } from "react";
import type { ApiDOIWorkflow } from "@/services/doiService";
import { DateInput } from "@/components/DateInput";

function fmtDate(d: string | null | undefined): string {
  if (!d) return "";
  return d.split("T")[0];
}

interface WorkflowDateCellProps {
  workflow: ApiDOIWorkflow;
  editable: boolean;
  onSave: (start: string, end: string) => Promise<void>;
  borderColor: string;
}

export function WorkflowDateCell({
  workflow,
  editable,
  onSave,
  borderColor,
}: WorkflowDateCellProps) {
  const [localStart, setLocalStart] = useState(fmtDate(workflow.start_date));
  const [localEnd, setLocalEnd] = useState(fmtDate(workflow.end_date));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const start = fmtDate(workflow.start_date);
    const end = fmtDate(workflow.end_date);
    setLocalStart(start);
    setLocalEnd(end);
    saved.current = { start, end };
  }, [workflow.start_date, workflow.end_date]);

  // Tracks what the server already has, so a blur that follows a change
  // doesn't fire a second identical PATCH (every date edit used to send two).
  const saved = useRef({
    start: fmtDate(workflow.start_date),
    end: fmtDate(workflow.end_date),
  });

  const save = async (s: string, e: string) => {
    if (saved.current.start === s && saved.current.end === e) return;
    saved.current = { start: s, end: e };
    setSaving(true);
    try {
      await onSave(s, e);
    } catch (err) {
      console.error("Failed to save workflow dates", err);
      // Allow a retry on the next interaction.
      saved.current = {
        start: fmtDate(workflow.start_date),
        end: fmtDate(workflow.end_date),
      };
    } finally {
      setSaving(false);
    }
  };

  // ── READ-ONLY mode ─────────────────────────────────────────────────────────
  if (!editable) {
    return (
      <td className="border px-3 py-2" style={{ borderColor }}>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1 text-[11px]">
            <span className="font-medium text-muted-foreground w-7 shrink-0">
              Start
            </span>
            <span className="text-foreground font-medium">
              {localStart || "—"}
            </span>
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            <span className="font-medium text-muted-foreground w-7 shrink-0">
              End
            </span>
            <span className="text-foreground font-medium">
              {localEnd || "—"}
            </span>
          </div>
        </div>
      </td>
    );
  }

  // ── EDITABLE mode ──────────────────────────────────────────────────────────
  return (
    <td className="border px-3 py-2" style={{ borderColor }}>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1">
          <span className="text-[10px] font-medium text-muted-foreground w-7 shrink-0">
            Start
          </span>
          <DateInput
            value={localStart}
            disabled={saving}
            onChange={(e) => {
              const v = e.target.value;
              setLocalStart(v);
              if (localEnd && v > localEnd) setLocalEnd("");
              if (v) save(v, localEnd);
            }}
            onBlur={() => save(localStart, localEnd)}
            className="h-6 w-full rounded border border-border bg-white px-1 text-[11px] outline-none focus:border-ring disabled:opacity-40 disabled:cursor-not-allowed"
          />
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[10px] font-medium text-muted-foreground w-7 shrink-0">
            End
          </span>
          <DateInput
            value={localEnd}
            min={localStart || undefined}
            disabled={saving}
            onChange={(e) => {
              const v = e.target.value;
              setLocalEnd(v);
              if (v) save(localStart, v);
            }}
            onBlur={() => save(localStart, localEnd)}
            className="h-6 w-full rounded border border-border bg-white px-1 text-[11px] outline-none focus:border-ring disabled:opacity-40 disabled:cursor-not-allowed"
          />
        </div>
        {saving && (
          <span className="text-[9px] text-muted-foreground animate-pulse">
            saving…
          </span>
        )}
      </div>
    </td>
  );
}
