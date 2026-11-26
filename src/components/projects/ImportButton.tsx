// components/projects/ImportButton.tsx
// Dashboard "Import" — loads historical transitions from an Excel (.xlsx) sheet.
// The file goes to the server twice: once as a dry run for the preview, then
// for real. Parsing, checks and saving all happen there.

import { useRef, useState } from "react";
import {
  Upload,
  Loader2,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  Download,
  X,
} from "lucide-react";
import { Button } from "@/components/ui-kit";
import {
  transitionService,
  type ImportFileResult,
  type ImportPreview,
} from "@/services/transitionService";
import { formatDMYOrDash } from "@/lib/dateFormat";
import { errorMessage } from "@/lib/utils";

const PREVIEW_ROWS = 5;
/** Messages listed per section; a 20k-row sheet would otherwise render them all. */
const MAX_MESSAGES = 200;

type Stage =
  | { kind: "closed" }
  | { kind: "preview"; file: File; preview: ImportPreview }
  | { kind: "importing"; total: number }
  | { kind: "done"; result: ImportFileResult }
  | { kind: "error"; message: string };

interface ImportButtonProps {
  lockedSSC: string | null;
  onImported: () => void;
}


export function ImportButton({ lockedSSC, onImported }: ImportButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [parsing, setParsing] = useState(false);
  const [stage, setStage] = useState<Stage>({ kind: "closed" });

  const handleFile = async (file: File) => {
    setParsing(true);
    try {
      const preview = await transitionService.importFile(file, {
        dryRun: true,
      });
      setStage({ kind: "preview", file, preview });
    } catch (e) {
      console.error("Import preview failed", e);
      setStage({
        kind: "error",
        message: errorMessage(
          e,
          "Could not read the file. Is it a valid Excel (.xlsx) file?",
        ),
      });
    } finally {
      setParsing(false);
    }
  };

  const handleImport = async (file: File, preview: ImportPreview) => {
    // The server parses and matches again, which also covers anything
    // imported since the preview was built.
    setStage({ kind: "importing", total: validRowCount(preview) });
    try {
      const result = await transitionService.importFile(file, {
        dryRun: false,
      });
      setStage({ kind: "done", result });
      if (result.imported.length || result.replaced.length) onImported();
    } catch (e) {
      console.error("Import failed", e);
      setStage({
        kind: "error",
        message: errorMessage(e, "The import failed. Please try again."),
      });
      // Rows may have been saved before the failure.
      onImported();
    }
  };

  const close = () => setStage({ kind: "closed" });

  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={parsing || stage.kind === "importing"}
        title="Import transitions from Excel"
        className="flex h-10 items-center gap-2 rounded-2xl border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:border-ring/50 disabled:opacity-50"
      >
        {parsing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Upload className="h-4 w-4 shrink-0" />
        )}
        <span className="hidden sm:inline text-xs">Import</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          // Reset so picking the same file again still fires onChange.
          e.target.value = "";
          if (file) void handleFile(file);
        }}
      />

      {stage.kind !== "closed" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center gap-3 border-b border-border p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft">
                <FileSpreadsheet className="h-5 w-5 text-brand" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-foreground">
                  Import Transitions
                </h3>
                <p className="truncate text-xs text-muted-foreground">
                  {stage.kind === "preview"
                    ? `${stage.file.name} · sheet "${stage.preview.sheetName}"`
                    : "Bring in data maintained in Excel."}
                </p>
              </div>
              {stage.kind !== "importing" && (
                <button
                  type="button"
                  onClick={close}
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 text-sm">
              {stage.kind === "error" && (
                <ErrorBox>
                  <p>{stage.message}</p>
                </ErrorBox>
              )}

              {stage.kind === "preview" && (
                <PreviewBody preview={stage.preview} lockedSSC={lockedSSC} />
              )}

              {stage.kind === "importing" && (
                <div className="flex flex-col items-center gap-3 py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-brand" />
                  <p className="text-muted-foreground">
                    Importing {stage.total} rows… This can take a few minutes
                    for a large sheet.
                  </p>
                </div>
              )}

              {stage.kind === "done" && (
                <ResultBody result={stage.result} />
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border p-4">
              <button
                type="button"
                onClick={() =>
                  void transitionService
                    .downloadImportTemplate()
                    .catch((e) =>
                      alert(errorMessage(e, "Could not download the template.")),
                    )
                }
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <Download className="h-3.5 w-3.5" /> Download template
              </button>
              <div className="flex items-center gap-3">
                {stage.kind === "preview" && (
                  <>
                    <Button variant="ghost" size="sm" onClick={close}>
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        void handleImport(stage.file, stage.preview)
                      }
                      disabled={validRowCount(stage.preview) === 0}
                    >
                      <Upload className="h-4 w-4" />
                      Import {validRowCount(stage.preview)} rows
                    </Button>
                  </>
                )}
                {(stage.kind === "done" || stage.kind === "error") && (
                  <Button size="sm" onClick={close}>
                    Close
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function validRowCount(preview: ImportPreview) {
  return preview.rows.filter((r) => !r.errors.length).length;
}

function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2 rounded-xl border border-rag-red/30 bg-rag-red/5 p-3 text-foreground">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rag-red" />
      <div className="min-w-0 flex-1 space-y-1">{children}</div>
    </div>
  );
}

function RowMessages({
  title,
  items,
  tone,
}: {
  title: string;
  items: { row: number; text: string }[];
  tone: "red" | "amber" | "muted";
}) {
  if (!items.length) return null;
  const toneClass = {
    red: "text-rag-red",
    amber: "text-rag-amber",
    muted: "text-muted-foreground",
  }[tone];
  return (
    <div className="mt-4">
      <p className={`mb-1.5 text-xs font-semibold ${toneClass}`}>{title}</p>
      <ul className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-border bg-background p-3 text-xs">
        {items.slice(0, MAX_MESSAGES).map((m, i) => (
          <li key={i}>
            <span className="font-medium">Row {m.row}:</span> {m.text}
          </li>
        ))}
        {items.length > MAX_MESSAGES && (
          <li className="text-muted-foreground">
            …and {items.length - MAX_MESSAGES} more
          </li>
        )}
      </ul>
    </div>
  );
}

function PreviewBody({
  preview: sheet,
  lockedSSC,
}: {
  preview: ImportPreview;
  lockedSSC: string | null;
}) {
  const invalid = sheet.rows.filter((r) => r.errors.length);
  const replacing = sheet.rows.filter((r) => !r.errors.length && r.replaces);
  const valid = sheet.rows.filter((r) => !r.errors.length && !r.replaces);
  // The Gantt draws bars from DOI dates only, so ticks alone leave it empty.
  const undated = valid.filter(
    (r) =>
      r.data.doiPlan &&
      !Object.values(r.data.doiPlan).some((p) => p.startDate || p.endDate),
  ).length;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <span className="rounded-full bg-rag-green/10 px-3 py-1 text-xs font-medium text-emerald-700">
          {valid.length} new — will be imported
        </span>
        {replacing.length > 0 && (
          <span className="rounded-full bg-rag-amber/10 px-3 py-1 text-xs font-medium text-yellow-700">
            {replacing.length} matching rows, will replace existing
          </span>
        )}
        {invalid.length > 0 && (
          <span className="rounded-full bg-rag-red/10 px-3 py-1 text-xs font-medium text-rag-red">
            {invalid.length} with errors (will be skipped)
          </span>
        )}
      </div>

      {(sheet.sheetSSC || lockedSSC) && (
        <p className="mt-3 text-xs text-muted-foreground">
          Rows without an SSC Type will be imported as{" "}
          {sheet.sheetSSC ?? lockedSSC}
          {sheet.sheetSSC ? " (from the sheet title)" : ""}.
        </p>
      )}
      {sheet.workflowColumns > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          {sheet.workflowColumns} DOI checklist columns recognised — ticks,
          stage dates and stage sign-offs will be imported too.
        </p>
      )}
      {undated > 0 && (
        <p className="mt-1 text-xs text-rag-amber">
          {undated} {undated === 1 ? "row has" : "rows have"} no DOI stage
          start/end dates — status and milestones will show on the Gantt chart,
          but no timeline bars. Fill the "Start date" / "End date" columns to
          get bars.
        </p>
      )}
      {sheet.unknownHeaders.length > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          Ignored columns: {sheet.unknownHeaders.join(", ")}
        </p>
      )}

      {valid.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-xs">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Row</th>
                <th className="px-3 py-2 font-medium">Service Area</th>
                <th className="px-3 py-2 font-medium">SSC</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Planned Start</th>
                <th className="px-3 py-2 font-medium">Go live Planned date</th>
                <th className="px-3 py-2 font-medium">DOI</th>
              </tr>
            </thead>
            <tbody>
              {valid.slice(0, PREVIEW_ROWS).map(({ data }) => (
                <tr key={data.row} className="border-t border-border">
                  <td className="px-3 py-2">{data.row}</td>
                  <td className="px-3 py-2">
                    {data.service_area || data.job_position || "—"}
                  </td>
                  <td className="px-3 py-2">{data.ssc_type}</td>
                  <td className="px-3 py-2">
                    {data.overall_status || "Yet to Start"}
                  </td>
                  <td className="px-3 py-2">
                    {formatDMYOrDash(data.planned_start_date)}
                  </td>
                  <td className="px-3 py-2">
                    {formatDMYOrDash(data.go_live_planned_date)}
                  </td>
                  <td className="px-3 py-2">{data.current_doi ?? 1}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {valid.length > PREVIEW_ROWS && (
            <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
              …and {valid.length - PREVIEW_ROWS} more
            </p>
          )}
        </div>
      )}

      <RowMessages
        title="Rows with errors"
        tone="red"
        items={invalid.map((r) => ({
          row: r.data.row,
          text: r.errors.join(" "),
        }))}
      />
      <RowMessages
        title="Warnings"
        tone="amber"
        items={[...valid, ...replacing].flatMap((r) =>
          r.warnings.map((text) => ({ row: r.data.row, text })),
        )}
      />
      <RowMessages
        title="Will replace"
        tone="muted"
        items={replacing.map((r) => ({
          row: r.data.row,
          text: `overwrites ${r.replaces}`,
        }))}
      />
    </>
  );
}

function ResultBody({ result }: { result: ImportFileResult }) {
  return (
    <>
      <div className="flex items-center gap-2">
        <CheckCircle2
          className={`h-5 w-5 ${result.imported.length || result.replaced.length ? "text-rag-green" : "text-muted-foreground"}`}
        />
        <p className="font-medium text-foreground">
          Imported {result.imported.length} of {result.total} rows
          {result.replaced.length > 0 &&
            ` · ${result.replaced.length} replaced existing`}
          .
        </p>
      </div>
      <RowMessages
        title="Not imported"
        tone="red"
        items={result.failed.map((f) => ({
          row: f.row,
          text: f.errors.join(" "),
        }))}
      />
      <RowMessages
        title="Imported with warnings"
        tone="amber"
        items={result.warnings.map((w) => ({ row: w.row, text: w.message }))}
      />
      <RowMessages
        title="Replaced"
        tone="muted"
        items={result.replaced.map((s) => ({
          row: s.row,
          text: `overwrote ${s.existing}`,
        }))}
      />
    </>
  );
}
