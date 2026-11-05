//components/ExportButton.tsx

import { useState } from "react";
import { Download, Loader2, Archive } from "lucide-react";
import * as XLSX from "xlsx";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import { doiService } from "@/services/doiService";
import { useAuth, visibleSSCFilter } from "@/lib/auth";
import { formatDMYOrDash } from "@/lib/dateFormat";

interface ExportButtonProps {
  sscType?: string;
  status?: string;
  q?: string;
  singleTransition?: ApiTransition;
  variant?: "dashboard" | "project";
}

function fmtDate(d: string | null | undefined): string {
  return formatDMYOrDash(d);
}

export async function buildWorkbook(transitions: ApiTransition[]) {
  const wb = XLSX.utils.book_new();

  const masterRows = transitions.map((t, i) => ({
    "S. No": i + 1,
    "Transition Code": t.transition_code ?? "",
    "Ref ID": t.ref_id ?? "",
    "Uniq ID": t.uniq_id ?? "",
    Unit: t.unit ?? "",
    Vertical: t.vertical ?? "",
    "Service Area": t.service_area ?? "",
    "Job Position": t.job_position ?? "",
    "SSC Type": t.ssc_type ?? "",
    "Required FTE": t.required_fte ?? "",
    "Capacity Type": t.capacity_type ?? "",
    "Responsible SSC": t.owner_name ?? "",
    "Responsible HQ": t.responsible_hq_name ?? "",
    "Planned Start": fmtDate(t.planned_start_date),
    "FTE Release Date": fmtDate(t.fte_release_date),
    "Start Date as per Release": fmtDate(t.start_date_as_per_release),
    "Agreement Date to Hire by HQ (Stakeholder)":
      t.agreement_date_to_hire_by_hq ?? "",
    "FTE Joining Date": fmtDate(t.fte_joining_date),
    "Candidate Name": t.candidate_name ?? "",
    "Hiring Inline with HQ Requirement":
      t.hiring_inline_with_hq_requirement ?? "",
    "Go live Planned date": fmtDate(t.go_live_planned_date),
    "Go-live actual Date": fmtDate(t.go_live_actual_date),
    "Overall Status": t.overall_status ?? "",
    "RAG Status": t.rag_status ?? "",
    "DOI in Progress": `DOI-${t.current_doi ?? 1}`,
    "Results since last update": t.results_text ?? "",
    "Next Steps": t.next_steps_text ?? "",
    "Critical Points": t.critical_points_text ?? "",
    Re: t.re ?? "",
    Year: t.transition_year ?? "",
    "Last Updated": fmtDate(t.updated_at),
  }));

  const ws1 = XLSX.utils.json_to_sheet(masterRows);
  autoWidth(ws1, masterRows);
  XLSX.utils.book_append_sheet(wb, ws1, "Transitions");

  const doiRows: Record<string, string | number>[] = [];
  const wfRows: Record<string, string | number>[] = [];

  // Fetched in parallel instead of one awaited round trip per transition, and
  // failures are collected rather than silently dropped — the old
  // `catch { /* skip */ }` produced a partial workbook with no warning.
  const failed: string[] = [];
  const stagesByTransition = await Promise.all(
    transitions.map(async (t) => {
      try {
        return { t, stages: await doiService.getAllStages(t.id) };
      } catch {
        failed.push(t.transition_code || String(t.id));
        return { t, stages: null };
      }
    }),
  );

  for (const { t, stages } of stagesByTransition) {
    if (stages) {
      for (const stage of stages) {
        const total = stage.workflows.length;
        const done = stage.workflows.filter((w) => w.is_completed).length;
        doiRows.push({
          "Transition Code": t.transition_code ?? "",
          "Service Area": t.service_area ?? "",
          "SSC Type": t.ssc_type ?? "",
          "DOI Stage No": stage.stage_no,
          "Stage Title": stage.stage_title,
          "Start Date": fmtDate(stage.start_date),
          "End Date": fmtDate(stage.end_date),
          "Workflows Complete": done,
          "Workflows Total": total,
          "Completion %":
            total > 0 ? `${Math.round((done / total) * 100)}%` : "0%",
          Submitted: stage.is_submitted ? "Yes" : "No",
        });
        for (const wf of stage.workflows) {
          wfRows.push({
            "Transition Code": t.transition_code ?? "",
            "Service Area": t.service_area ?? "",
            "SSC Type": t.ssc_type ?? "",
            "DOI Stage": stage.stage_title,
            "Workflow #": wf.workflow_seq,
            Workflow: wf.workflow_label,
            Completed: wf.is_completed ? "Yes" : "No",
          });
        }
      }
    }
  }

  const ws2 = XLSX.utils.json_to_sheet(
    doiRows.length ? doiRows : [{ Note: "No DOI data" }],
  );
  autoWidth(ws2, doiRows);
  XLSX.utils.book_append_sheet(wb, ws2, "DOI Progress");

  const ws3 = XLSX.utils.json_to_sheet(
    wfRows.length ? wfRows : [{ Note: "No workflow data" }],
  );
  autoWidth(ws3, wfRows);
  XLSX.utils.book_append_sheet(wb, ws3, "Workflow Detail");

  return { wb, failed };
}

function autoWidth(ws: XLSX.WorkSheet, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  ws["!cols"] = headers.map((h) => ({
    wch: Math.min(
      Math.max(h.length, ...rows.map((r) => String(r[h] ?? "").length)) + 2,
      60,
    ),
  }));
}

function ExportBtn({
  loading,
  onClick,
  icon,
  label,
  variant,
}: {
  loading: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  variant: "dashboard" | "project";
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={
        variant === "project"
          ? "inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          : "inline-flex items-center gap-2 h-11 rounded-2xl border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      }
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {loading ? "Exporting…" : label}
    </button>
  );
}

export function ExportButton({
  sscType,
  status,
  q,
  singleTransition,
  variant = "dashboard",
}: ExportButtonProps) {
  const [loadingActive, setLoadingActive] = useState(false);
  const [loadingArchived, setLoadingArchived] = useState(false);
  const { user } = useAuth();
  const scopeFilter = visibleSSCFilter(user?.role);

  const buildFilters = () => {
    const filters: Record<string, string> = {};
    if (scopeFilter !== "ALL") filters.ssc_type = scopeFilter;
    else if (sscType && sscType !== "ALL") filters.ssc_type = sscType;
    if (status && status !== "ALL") filters.status = status;
    if (q?.trim()) filters.q = q.trim();
    return filters;
  };

  const handleExportActive = async () => {
    setLoadingActive(true);
    try {
      const transitions = singleTransition
        ? [singleTransition]
        : await transitionService.getAll(buildFilters());
      const { wb, failed } = await buildWorkbook(transitions);
      const scopeLabel = scopeFilter !== "ALL" ? `_${scopeFilter}` : "";
      const fileName = singleTransition
        ? `${singleTransition.transition_code}_${new Date().toISOString().split("T")[0]}.xlsx`
        : `PxC_Transitions${scopeLabel}_${new Date().toISOString().split("T")[0]}.xlsx`;
      XLSX.writeFile(wb, fileName);
      if (failed.length) {
        alert(
          `Exported, but DOI data could not be loaded for: ${failed.join(", ")}`,
        );
      }
    } catch (e) {
      console.error("Export failed", e);
      alert("Export failed. Please try again.");
    } finally {
      setLoadingActive(false);
    }
  };

  const handleExportArchived = async () => {
    setLoadingArchived(true);
    try {
      const transitions = await transitionService.getArchived(buildFilters());
      if (transitions.length === 0) {
        alert("No archived transitions found.");
        return;
      }
      const { wb, failed } = await buildWorkbook(transitions);
      const scopeLabel = scopeFilter !== "ALL" ? `_${scopeFilter}` : "";
      const fileName = `PxC_Archived_Transitions${scopeLabel}_${new Date().toISOString().split("T")[0]}.xlsx`;
      XLSX.writeFile(wb, fileName);
      if (failed.length) {
        alert(
          `Exported, but DOI data could not be loaded for: ${failed.join(", ")}`,
        );
      }
    } catch (e) {
      console.error("Archived export failed", e);
      alert("Export failed. Please try again.");
    } finally {
      setLoadingArchived(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <ExportBtn
        loading={loadingActive}
        onClick={handleExportActive}
        icon={<Download className="h-4 w-4" />}
        label={singleTransition ? "Export Excel" : "Export Excel"}
        variant={variant}
      />
      {/* Archived export — only on dashboard, not single project */}
      {!singleTransition && (
        <ExportBtn
          loading={loadingArchived}
          onClick={handleExportArchived}
          icon={<Archive className="h-4 w-4" />}
          label="Export Archived"
          variant={variant}
        />
      )}
    </div>
  );
}
