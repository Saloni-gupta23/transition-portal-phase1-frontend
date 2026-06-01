// components/doi-stage-matrix/MatrixTable.tsx
import type { ApiDOIStage } from "@/services/doiService";
import type { StageDraft, WorkflowDraft } from "./types";
import { DATE_INPUT_CLS } from "./types";

const TEAL = "#0a7c86";
const TEAL_DARK = "#005f68";
const BLUE = "#dbe9f8";
const BORDER = "#1f2937";

const blockKeyboard = (e: React.KeyboardEvent) => e.preventDefault();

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
    // overflow-x-auto here so the table scrolls horizontally inside the modal
    <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-sm">
      <table
        className="border-collapse text-[13px]"
        style={{ minWidth: "max-content", width: "100%" }}
      >
        <thead>
          <tr>
            {/* DOI number — fixed narrow */}
            <th
              className="border px-4 py-3 text-left font-bold whitespace-nowrap"
              style={{
                backgroundColor: TEAL,
                borderColor: BORDER,
                color: "#fff",
                minWidth: 80,
              }}
            >
              DOI {stageNo}
            </th>
            {/* Start date — fixed width, no wrap */}
            <th
              className="border px-4 py-3 text-left font-bold whitespace-nowrap"
              style={{
                backgroundColor: TEAL,
                borderColor: BORDER,
                color: "#fff",
                minWidth: 160,
              }}
            >
              DOI {stageNo} - Start Date
            </th>
            {/* End date — fixed width, no wrap */}
            <th
              className="border px-4 py-3 text-left font-bold whitespace-nowrap"
              style={{
                backgroundColor: TEAL,
                borderColor: BORDER,
                color: "#fff",
                minWidth: 160,
              }}
            >
              DOI {stageNo} - End Date
            </th>
            {/* Workflow columns — min width so content fits */}
            {workflows.map((wf) => (
              <th
                key={wf.workflow_seq}
                className="border px-4 py-3 text-left align-top text-[12px] font-semibold leading-5"
                style={{
                  backgroundColor: BLUE,
                  borderColor: BORDER,
                  color: "#000",
                  minWidth: 220,
                  maxWidth: 280,
                }}
              >
                {wf.workflow_label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {/* DOI label */}
            <td
              className="border px-4 py-3 text-[16px] font-semibold whitespace-nowrap"
              style={{
                backgroundColor: TEAL,
                borderColor: BORDER,
                color: "#fff",
              }}
            >
              X
            </td>

            {/* Stage Start — read only */}
            <td
              className="border px-4 py-3 whitespace-nowrap"
              style={{ backgroundColor: TEAL, borderColor: BORDER }}
            >
              <div
                className="h-8 rounded px-2 flex items-center text-[13px] text-white font-medium select-none"
                style={{ backgroundColor: TEAL_DARK, minWidth: 130 }}
              >
                {draft.start_date || "—"}
              </div>
              {prevStageEnd && (
                <div className="mt-0.5 text-[10px] text-white/70">
                  Min: {prevStageEnd}
                </div>
              )}
            </td>

            {/* Stage End — read only */}
            <td
              className="border px-4 py-3 whitespace-nowrap"
              style={{ backgroundColor: TEAL, borderColor: BORDER }}
            >
              <div
                className="h-8 rounded px-2 flex items-center text-[13px] text-white font-medium select-none"
                style={{ backgroundColor: TEAL_DARK, minWidth: 130 }}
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
                  style={{
                    borderColor: BORDER,
                    verticalAlign: "top",
                    minWidth: 220,
                  }}
                >
                  {/* Checkbox */}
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

                  {/* Start + End on single line */}
                  <div className="flex items-center gap-1.5">
                    <span className="w-7 shrink-0 text-[10px] font-medium text-muted-foreground">
                      Start
                    </span>
                    <input
                      type="date"
                      value={wfd.start_date}
                      disabled={!editable}
                      onKeyDown={blockKeyboard}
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
                      onKeyDown={blockKeyboard}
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
