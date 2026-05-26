import { useState, useEffect, useCallback } from "react";
import { DOI_STAGES } from "@/data/doiData";
import { WorkflowDateCell } from "@/components/doi/WorkflowDateCell";
import type { ApiDOIStage } from "@/services/doiService";

function fmtDate(d: string | null | undefined): string {
  if (!d) return "";
  return d.split("T")[0];
}

const GREEN = "#08b34b";
const BLUE = "#dbe9f8";
const BORDER = "#1f2937";

interface DOIStageMatrixProps {
  project: any;
  stageKey: string;
  apiStage: ApiDOIStage | undefined;
  editable: boolean;
  onToggle: (seq: number, current: boolean) => void;
  onUpdateStageDates: (start: string, end: string) => Promise<void>;
  onUpdateWorkflowDates: (
    seq: number,
    start: string,
    end: string
  ) => Promise<void>;
  prevStageEnd?: string;
  nextStageStart?: string;
}

export function DOIStageMatrix({
  project,
  stageKey,
  apiStage,
  editable,
  onToggle,
  onUpdateStageDates,
  onUpdateWorkflowDates,
  prevStageEnd,
  nextStageStart,
}: DOIStageMatrixProps) {
  const stage = DOI_STAGES.find((s) => s.key === stageKey);
  const isDOI1 = stageKey === "strategic-planning";
  const workflows = apiStage?.workflows ?? [];

  const firstWfWithStart = workflows.find((w) => w.start_date);
  const firstWfStart = firstWfWithStart
    ? fmtDate(firstWfWithStart.start_date)
    : "";

  const wfsWithEnd = workflows.filter((w) => w.end_date);
  const lastWfEnd =
    wfsWithEnd.length > 0
      ? fmtDate(wfsWithEnd[wfsWithEnd.length - 1].end_date)
      : "";

  const derivedStart =
    fmtDate(apiStage?.start_date) ||
    firstWfStart ||
    (isDOI1 ? fmtDate(project.plannedStart) : "");
  const derivedEnd = fmtDate(apiStage?.end_date) || lastWfEnd;

  const [stageStart, setStageStart] = useState(derivedStart);
  const [stageEnd, setStageEnd] = useState(derivedEnd);
  const [savingStage, setSavingStage] = useState(false);

  const workflowDatesSig = workflows
    .map((w) => (w.start_date ?? "") + "|" + (w.end_date ?? ""))
    .join(",");

  useEffect(() => {
    const newStart =
      fmtDate(apiStage?.start_date) ||
      firstWfStart ||
      (isDOI1 ? fmtDate(project.plannedStart) : "");
    const newEnd = fmtDate(apiStage?.end_date) || lastWfEnd;
    setStageStart(newStart);
    setStageEnd(newEnd);
  }, [
    stageKey,
    apiStage?.start_date,
    apiStage?.end_date,
    firstWfStart,
    lastWfEnd,
    workflowDatesSig,
  ]);

  const saveStage = useCallback(
    async (s: string, e: string) => {
      setSavingStage(true);
      try {
        await onUpdateStageDates(s, e);
      } finally {
        setSavingStage(false);
      }
    },
    [onUpdateStageDates]
  );

  const handleStageStartChange = useCallback(
    async (v: string) => {
      setStageStart(v);
      if (stageEnd && v > stageEnd) setStageEnd("");
      if (v) await saveStage(v, stageEnd);
    },
    [stageEnd, saveStage]
  );

  const handleStageEndChange = useCallback(
    async (v: string) => {
      setStageEnd(v);
      if (v) {
        await saveStage(stageStart, v);
        const lastWf = workflows[workflows.length - 1];
        if (lastWf && !lastWf.end_date) {
          await onUpdateWorkflowDates(
            lastWf.workflow_seq,
            fmtDate(lastWf.start_date),
            v
          );
        }
      }
    },
    [stageStart, workflows, saveStage, onUpdateWorkflowDates]
  );

  if (!stage) return null;

  const stageDateInputStyle = {
    backgroundColor: GREEN,
    border: "none",
    color: "#000",
    fontSize: "13px",
    outline: "none",
    width: "100%",
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-sm">
      <table className="min-w-full border-collapse text-[13px]">
        <thead>
          <tr>
            <th
              className="w-[110px] border px-4 py-3 text-left font-bold"
              style={{
                backgroundColor: GREEN,
                borderColor: BORDER,
                color: "#000",
              }}
            >
              DOI {stage.stage}
            </th>
            <th
              className="w-[160px] border px-4 py-3 text-left font-bold"
              style={{
                backgroundColor: GREEN,
                borderColor: BORDER,
                color: "#000",
              }}
            >
              Stage Start
            </th>
            <th
              className="w-[160px] border px-4 py-3 text-left font-bold"
              style={{
                backgroundColor: GREEN,
                borderColor: BORDER,
                color: "#000",
              }}
            >
              Stage End
            </th>
            {workflows.map((wf) => (
              <th
                key={wf.workflow_seq}
                className="min-w-[200px] border px-4 py-3 text-left align-top text-[12px] font-semibold leading-5"
                style={{
                  backgroundColor: BLUE,
                  borderColor: BORDER,
                  color: "#000",
                }}
              >
                {wf.workflow_label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* Checkbox + stage date row */}
          <tr>
            <td
              className="border px-4 py-3 text-[16px] font-semibold"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              X
            </td>

            {/* Stage Start */}
            <td
              className="border px-2 py-2"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              {editable ? (
                <>
                  <input
                    type="date"
                    value={stageStart}
                    disabled={savingStage}
                    min={prevStageEnd || undefined}
                    onChange={(e) => handleStageStartChange(e.target.value)}
                    onBlur={() => saveStage(stageStart, stageEnd)}
                    style={stageDateInputStyle}
                    className="h-8 px-2 rounded cursor-pointer disabled:opacity-50"
                  />
                  {prevStageEnd && (
                    <div className="text-[10px] text-emerald-900 mt-0.5">
                      Min: {prevStageEnd}
                    </div>
                  )}
                </>
              ) : (
                <span className="text-[13px]">{stageStart || "—"}</span>
              )}
            </td>

            {/* Stage End */}
            <td
              className="border px-2 py-2"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              {editable ? (
                <>
                  <input
                    type="date"
                    value={stageEnd}
                    disabled={savingStage}
                    min={stageStart || prevStageEnd || undefined}
                    max={nextStageStart || undefined}
                    onChange={(e) => handleStageEndChange(e.target.value)}
                    onBlur={() => saveStage(stageStart, stageEnd)}
                    style={stageDateInputStyle}
                    className="h-8 px-2 rounded cursor-pointer disabled:opacity-50"
                  />
                  {nextStageStart && (
                    <div className="text-[10px] text-emerald-900 mt-0.5">
                      Max: {nextStageStart}
                    </div>
                  )}
                </>
              ) : (
                <span className="text-[13px]">{stageEnd || "—"}</span>
              )}
            </td>

            {/* Workflow checkboxes — show checkbox only when editable, else show ✓ / — */}
            {workflows.map((wf) => (
              <td
                key={wf.workflow_seq}
                className="border px-4 py-3 text-center"
                style={{ borderColor: BORDER }}
              >
                <div className="flex flex-col items-center gap-1">
                  {editable ? (
                    <>
                      <span className="text-[16px] font-semibold">
                        {wf.is_completed ? "x" : ""}
                      </span>
                      <input
                        type="checkbox"
                        checked={wf.is_completed}
                        onChange={() =>
                          onToggle(wf.workflow_seq, wf.is_completed)
                        }
                        className="h-4 w-4 rounded border-border"
                      />
                    </>
                  ) : (
                    <span className="text-[15px] font-semibold">
                      {wf.is_completed ? "✓" : "—"}
                    </span>
                  )}
                </div>
              </td>
            ))}
          </tr>

          {/* Per-workflow date row */}
          <tr>
            <td
              className="border px-3 py-2 text-[11px] font-semibold text-muted-foreground"
              style={{ borderColor: BORDER }}
            >
              Dates
            </td>
            <td
              className="border px-3 py-2 text-[11px] text-muted-foreground"
              style={{ borderColor: BORDER }}
            >
              per workflow →
            </td>
            <td className="border px-3 py-2" style={{ borderColor: BORDER }} />
            {workflows.map((wf) => (
              <WorkflowDateCell
                key={wf.workflow_seq}
                workflow={wf}
                editable={editable}
                onSave={(s, e) => onUpdateWorkflowDates(wf.workflow_seq, s, e)}
                borderColor={BORDER}
              />
            ))}
          </tr>
        </tbody>
      </table>
      {savingStage && (
        <div className="px-4 py-1 text-[11px] text-muted-foreground animate-pulse">
          Saving…
        </div>
      )}
    </div>
  );
}
