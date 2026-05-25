import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import * as XLSX from "xlsx";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import { doiService } from "@/services/doiService";
import { useAuth, visibleSSCFilter } from "@/lib/auth";

interface ExportButtonProps {
  // For dashboard — pass current filters
  sscType?: string;
  status?: string;
  q?: string;
  // For project detail — pass a single transition
  singleTransition?: ApiTransition;
  variant?: "dashboard" | "project";
}

function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return d ?? "—";
  }
}

async function buildWorkbook(transitions: ApiTransition[]) {
  const wb = XLSX.utils.book_new();

  // ── Sheet 1: Master Transition List ──
  const masterRows = transitions.map((t, i) => ({
    "S. No": i + 1,
    "Transition Code": t.transition_code ?? "",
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
    "Cutover Date": fmtDate(t.cutover_date),
    "Hypercare Start": fmtDate(t.hypercare_start_date),
    "Hypercare End": fmtDate(t.hypercare_end_date),
    "Overall Status": t.overall_status ?? "",
    "RAG Status": t.rag_status ?? "",
    "Current DOI Stage": t.current_doi ?? 1,
    "Results since last update": t.results_text ?? "",
    "Next Steps": t.next_steps_text ?? "",
    "Critical Points": t.critical_points_text ?? "",
    "Last Updated": fmtDate(t.updated_at),
  }));

  const ws1 = XLSX.utils.json_to_sheet(masterRows);
  autoWidth(ws1, masterRows);
  XLSX.utils.book_append_sheet(wb, ws1, "Transitions");

  // ── Sheet 2: DOI Stage Progress ──
  const doiRows: Record<string, string | number>[] = [];
  // ── Sheet 3: Workflow Detail ──
  const wfRows: Record<string, string | number>[] = [];

  for (const t of transitions) {
    try {
      const stages = await doiService.getAllStages(t.id);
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
    } catch {
      /* skip */
    }
  }

  const ws2 = XLSX.utils.json_to_sheet(
    doiRows.length ? doiRows : [{ Note: "No DOI data" }]
  );
  autoWidth(ws2, doiRows);
  XLSX.utils.book_append_sheet(wb, ws2, "DOI Progress");

  const ws3 = XLSX.utils.json_to_sheet(
    wfRows.length ? wfRows : [{ Note: "No workflow data" }]
  );
  autoWidth(ws3, wfRows);
  XLSX.utils.book_append_sheet(wb, ws3, "Workflow Detail");

  return wb;
}

function autoWidth(ws: XLSX.WorkSheet, rows: Record<string, any>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  ws["!cols"] = headers.map((h) => ({
    wch: Math.min(
      Math.max(h.length, ...rows.map((r) => String(r[h] ?? "").length)) + 2,
      60
    ),
  }));
}

export function ExportButton({
  sscType,
  status,
  q,
  singleTransition,
  variant = "dashboard",
}: ExportButtonProps) {
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const scopeFilter = visibleSSCFilter(user?.role);

  const handleExport = async () => {
    setLoading(true);
    try {
      let transitions: ApiTransition[] = [];

      if (singleTransition) {
        // Project-level export — just this one transition
        transitions = [singleTransition];
      } else {
        // Dashboard export — apply current filters AND scope
        const filters: Record<string, string> = {};
        // Always enforce scope — TSSC Lead can only export TSSC etc.
        if (scopeFilter !== "ALL") {
          filters.ssc_type = scopeFilter;
        } else if (sscType && sscType !== "ALL") {
          filters.ssc_type = sscType;
        }
        if (status && status !== "ALL") filters.status = status;
        if (q?.trim()) filters.q = q.trim();
        transitions = await transitionService.getAll(filters);
      }

      const wb = await buildWorkbook(transitions);

      const scopeLabel = scopeFilter !== "ALL" ? `_${scopeFilter}` : "";
      const fileName = singleTransition
        ? `${singleTransition.transition_code}_${new Date().toISOString().split("T")[0]}.xlsx`
        : `PxC_Transitions${scopeLabel}_${new Date().toISOString().split("T")[0]}.xlsx`;

      XLSX.writeFile(wb, fileName);
    } catch (e) {
      console.error("Export failed", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      className={
        variant === "project"
          ? "inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          : "inline-flex items-center gap-2 h-11 rounded-2xl border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      }
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" /> Exporting…
        </>
      ) : (
        <>
          <Download className="h-4 w-4" /> Export Excel
        </>
      )}
    </button>
  );
}
