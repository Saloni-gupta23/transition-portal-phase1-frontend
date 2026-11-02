// components/doi-stage-matrix/MatrixTable.tsx
import { AlertCircle } from "lucide-react";
import type { ApiDOIStage } from "@/services/doiService";
import type { StageDraft, WorkflowDraft } from "./types";
import { DATE_INPUT_CLS } from "./types";
import { Checkbox } from "@/components/ui/checkbox";
import { DATE_RANGE_MESSAGE, isEndBeforeStart } from "@/lib/dateRange";
import { warnInvalidDateRange } from "@/lib/dateWarning";
import { DateInput } from "@/components/DateInput";
import { formatDMY, formatDMYOrDash } from "@/lib/dateFormat";

const TEAL = "#0a7c86";
const TEAL_DARK = "#005f68";
const BLUE = "#dbe9f8";
const BORDER = "#1f2937";

const blockKeyboard = (e: React.KeyboardEvent) => e.preventDefault();

const DATE_INPUT_ERROR_CLS =
  "h-8 w-full rounded border border-rag-red bg-rag-red/5 px-2 text-[11px] outline-none " +
  "focus:border-rag-red disabled:opacity-40 disabled:cursor-not-allowed";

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
    val: string | boolean,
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
  const stageRangeInvalid = isEndBeforeStart(draft.start_date, draft.end_date);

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
                {formatDMYOrDash(draft.start_date)}
              </div>
              {prevStageEnd && (
                <div className="mt-0.5 text-[10px] text-white/70">
                  Min: {formatDMY(prevStageEnd)}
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
                {formatDMYOrDash(draft.end_date)}
              </div>
              {nextStageStart && (
                <div className="mt-0.5 text-[10px] text-white/70">
                  Max: {formatDMY(nextStageStart)}
                </div>
              )}
              {stageRangeInvalid && (
                <div className="mt-1 flex max-w-[160px] items-start gap-1 text-[10px] leading-tight text-white">
                  <AlertCircle className="mt-px h-3 w-3 shrink-0" />
                  <span>Stage ends before it starts.</span>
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
              // Changing the start past an existing end used to wipe the end
              // date without telling anyone. Keep the value and flag it.
              const invalidRange = isEndBeforeStart(
                wfd.start_date,
                wfd.end_date,
              );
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
                      <Checkbox
                        checked={wfd?.is_completed ?? false}
                        disabled={
                          !wfd.is_completed && !(wfd.start_date && wfd.end_date)
                        }
                        title={
                          !wfd.is_completed && !(wfd.start_date && wfd.end_date)
                            ? "Fill in the start and end dates first"
                            : undefined
                        }
                        onCheckedChange={() =>
                          onWfField(
                            wf.workflow_seq,
                            "is_completed",
                            !(wfd?.is_completed ?? false),
                          )
                        }
                      />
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
                    <DateInput
                      value={wfd.start_date}
                      disabled={!editable}
                      onKeyDown={blockKeyboard}
                      onChange={(e) => {
                        const v = e.target.value;
                        onWfField(wf.workflow_seq, "start_date", v);
                        warnInvalidDateRange(
                          v,
                          wfd.end_date,
                          wf.workflow_label,
                        );
                      }}
                      className={
                        invalidRange ? DATE_INPUT_ERROR_CLS : DATE_INPUT_CLS
                      }
                      aria-invalid={invalidRange}
                    />
                    <span className="w-6 shrink-0 text-[10px] font-medium text-muted-foreground">
                      End
                    </span>
                    <DateInput
                      value={wfd.end_date}
                      min={wfd.start_date || undefined}
                      disabled={!editable || !wfd.start_date}
                      onKeyDown={blockKeyboard}
                      onChange={(e) => {
                        const v = e.target.value;
                        onWfField(wf.workflow_seq, "end_date", v);
                        warnInvalidDateRange(
                          wfd.start_date,
                          v,
                          wf.workflow_label,
                        );
                      }}
                      className={
                        invalidRange ? DATE_INPUT_ERROR_CLS : DATE_INPUT_CLS
                      }
                      aria-invalid={invalidRange}
                    />
                  </div>

                  {invalidRange && (
                    <p className="mt-1 flex items-start gap-1 text-[10px] leading-tight text-rag-red">
                      <AlertCircle className="mt-px h-3 w-3 shrink-0" />
                      {DATE_RANGE_MESSAGE}
                    </p>
                  )}
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
