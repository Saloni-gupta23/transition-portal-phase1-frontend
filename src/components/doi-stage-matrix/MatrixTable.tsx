// components/doi-stage-matrix/MatrixTable.tsx
import type { ApiDOIStage } from "@/services/doiService";
import type { StageDraft, WorkflowDraft } from "./types";
import { DATE_INPUT_CLS } from "./types";

// App palette teal — matches dashboard header
const TEAL = "#0a7c86";
const TEAL_DARK = "#005f68";
const BLUE = "#dbe9f8";
const BORDER = "#1f2937";

interface MatrixTableProps {
  stageNo: number;
  workflows: ApiDOIStage["workflows"];
  draft: StageDraft;
  editable: boolean;
  prevStageEnd?: string;
  nextStageStart?: string;
  onStageStartChange: (v: string) => void;
  onStageEndChange: (v: string) => void;
  onWfField: (
    seq: number,
    field: keyof WorkflowDraft,
    val: string | boolean
  ) => void;
}

export function MatrixTable({
  stageNo,
  workflows,
  draft,
  editable,
  prevStageEnd,
  nextStageStart,
  onStageStartChange,
  onStageEndChange,
  onWfField,
}: MatrixTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-sm">
      <table className="min-w-full border-collapse text-[13px]">
        <thead>
          <tr>
            {/* DOI number cell */}
            <th
              className="w-[110px] border px-4 py-3 text-left font-bold"
              style={{
                backgroundColor: TEAL,
                borderColor: BORDER,
                color: "#fff",
              }}
            >
              DOI {stageNo}
            </th>
            {/* Start date header */}
            <th
              className="w-[160px] border px-4 py-3 text-left font-bold"
              style={{
                backgroundColor: TEAL,
                borderColor: BORDER,
                color: "#fff",
              }}
            >
              DOI {stageNo} - Start Date
            </th>
            {/* End date header */}
            <th
              className="w-[160px] border px-4 py-3 text-left font-bold"
              style={{
                backgroundColor: TEAL,
                borderColor: BORDER,
                color: "#fff",
              }}
            >
              DOI {stageNo} - End Date
            </th>
            {/* Workflow columns */}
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
          {/* ── Single row: stage dates (read-only) + workflow checkboxes + dates ── */}
          <tr>
            {/* DOI label */}
            <td
              className="border px-4 py-3 text-[16px] font-semibold"
              style={{
                backgroundColor: TEAL,
                borderColor: BORDER,
                color: "#fff",
              }}
            >
              X
            </td>

            {/* Stage Start — read only display */}
            <td
              className="border px-4 py-3"
              style={{ backgroundColor: TEAL, borderColor: BORDER }}
            >
              <div
                className="h-8 w-full rounded px-2 flex items-center text-[13px] text-white font-medium select-none"
                style={{ backgroundColor: TEAL_DARK }}
              >
                {draft.start_date || "—"}
              </div>
              {prevStageEnd && (
                <div className="mt-0.5 text-[10px] text-white/70">
                  Min: {prevStageEnd}
                </div>
              )}
            </td>

            {/* Stage End — read only display */}
            <td
              className="border px-4 py-3"
              style={{ backgroundColor: TEAL, borderColor: BORDER }}
            >
              <div
                className="h-8 w-full rounded px-2 flex items-center text-[13px] text-white font-medium select-none"
                style={{ backgroundColor: TEAL_DARK }}
              >
                {draft.end_date || "—"}
              </div>
              {nextStageStart && (
                <div className="mt-0.5 text-[10px] text-white/70">
                  Max: {nextStageStart}
                </div>
              )}
            </td>

            {/* Per-workflow: checkbox + start/end on one line */}
            {workflows.map((wf) => {
              const wfd: WorkflowDraft = draft.workflows[wf.workflow_seq] ?? {
                start_date: "",
                end_date: "",
                is_completed: false,
              };
              return (
                <td
                  key={wf.workflow_seq}
                  className="border px-3 py-3"
                  style={{ borderColor: BORDER, verticalAlign: "top" }}
                >
                  {/* Checkbox row */}
                  <div className="mb-2 flex items-center justify-center gap-1">
                    {editable ? (
                      <>
                        <span className="text-[15px] font-semibold">
                          {wfd?.is_completed ? "x" : ""}
                        </span>
                        <input
                          type="checkbox"
                          checked={wfd?.is_completed ?? false}
                          onChange={() =>
                            onWfField(
                              wf.workflow_seq,
                              "is_completed",
                              !(wfd?.is_completed ?? false)
                            )
                          }
                          className="h-4 w-4 rounded border-border"
                        />
                      </>
                    ) : (
                      <span className="text-[15px] font-semibold">
                        {wfd?.is_completed ? "✓" : "—"}
                      </span>
                    )}
                  </div>

                  {/* Start + End on a single line */}
                  <div className="flex items-center gap-1.5">
                    <span className="w-7 shrink-0 text-[10px] font-medium text-muted-foreground">
                      Start
                    </span>
                    <input
                      type="date"
                      value={wfd.start_date}
                      disabled={!editable}
                      onChange={(e) => {
                        const v = e.target.value;
                        onWfField(wf.workflow_seq, "start_date", v);
                        if (wfd.end_date && v > wfd.end_date)
                          onWfField(wf.workflow_seq, "end_date", "");
                      }}
                      className={DATE_INPUT_CLS}
                    />
                    <span className="w-6 shrink-0 text-[10px] font-medium text-muted-foreground">
                      End
                    </span>
                    <input
                      type="date"
                      value={wfd.end_date}
                      min={wfd.start_date || undefined}
                      disabled={!editable || !wfd.start_date}
                      onChange={(e) =>
                        onWfField(wf.workflow_seq, "end_date", e.target.value)
                      }
                      className={DATE_INPUT_CLS}
                    />
                  </div>
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
