// components/doi/doi-stage-matrix/MatrixTable.tsx

import type { ApiDOIStage } from "@/services/doiService";
import type { StageDraft, WorkflowDraft } from "./types";
import { GREEN, BLUE, BORDER, DATE_INPUT_CLS, STAGE_DATE_STYLE } from "./types";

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
            <th
              className="w-[110px] border px-4 py-3 text-left font-bold"
              style={{
                backgroundColor: GREEN,
                borderColor: BORDER,
                color: "#000",
              }}
            >
              DOI {stageNo}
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
          {/* ── Row 1: stage dates + workflow checkboxes ──────────── */}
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
                    value={draft.start_date}
                    min={prevStageEnd || undefined}
                    onChange={(e) => onStageStartChange(e.target.value)}
                    style={STAGE_DATE_STYLE}
                    className="h-8 cursor-pointer rounded px-2"
                  />
                  {/* {prevStageEnd && (
                    <div className="mt-0.5 text-[10px] text-emerald-900">
                      Min: {prevStageEnd}
                    </div>
                  )} */}
                </>
              ) : (
                <span className="text-[13px]">{draft.start_date || "—"}</span>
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
                    value={draft.end_date}
                    min={draft.start_date || prevStageEnd || undefined}
                    max={nextStageStart || undefined}
                    onChange={(e) => onStageEndChange(e.target.value)}
                    style={STAGE_DATE_STYLE}
                    className="h-8 cursor-pointer rounded px-2"
                  />
                  {nextStageStart && (
                    <div className="mt-0.5 text-[10px] text-emerald-900">
                      Max: {nextStageStart}
                    </div>
                  )}
                </>
              ) : (
                <span className="text-[13px]">{draft.end_date || "—"}</span>
              )}
            </td>

            {/* Per-workflow checkbox */}
            {workflows.map((wf) => {
              const wfd = draft.workflows[wf.workflow_seq];
              return (
                <td
                  key={wf.workflow_seq}
                  className="border px-4 py-3 text-center"
                  style={{ borderColor: BORDER }}
                >
                  <div className="flex flex-col items-center gap-1">
                    {editable ? (
                      <>
                        <span className="text-[16px] font-semibold">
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
                </td>
              );
            })}
          </tr>

          {/* ── Row 2: per-workflow dates ─────────────────────────── */}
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

            {workflows.map((wf) => {
              const wfd: WorkflowDraft = draft.workflows[wf.workflow_seq] ?? {
                start_date: "",
                end_date: "",
                is_completed: false,
              };
              return (
                <td
                  key={wf.workflow_seq}
                  className="border px-3 py-2"
                  style={{ borderColor: BORDER }}
                >
                  <div className="flex flex-col gap-1.5">
                    {/* Start */}
                    <div className="flex items-center gap-1">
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
                    </div>
                    {/* End */}
                    <div className="flex items-center gap-1">
                      <span className="w-7 shrink-0 text-[10px] font-medium text-muted-foreground">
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
