//components/doi/WorkflowDateCell.tsx

import { useState, useEffect } from "react";
import type { ApiDOIWorkflow } from "@/services/doiService";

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
    setLocalStart(fmtDate(workflow.start_date));
    setLocalEnd(fmtDate(workflow.end_date));
  }, [workflow.start_date, workflow.end_date]);

  const save = async (s: string, e: string) => {
    setSaving(true);
    try {
      await onSave(s, e);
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
          <input
            type="date"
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
          <input
            type="date"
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
