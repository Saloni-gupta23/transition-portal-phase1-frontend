import { useState, useRef, useEffect } from "react";
import {
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Clock,
  CheckCircle2,
  Leaf,
  Download,
  Archive,
  ChevronDown,
} from "lucide-react";
import * as XLSX from "xlsx";
import { Loader2 } from "lucide-react";
import type { SSCType } from "@/data/mock";
import type { ApiDOIStage } from "@/services/doiService";
import { transitionService } from "@/services/transitionService";
import { doiService } from "@/services/doiService";
import { GreenDOIPanel } from "@/components/projects/GreenDOIPanel";
import { cn } from "@/lib/utils";
import type { Project } from "@/data/mock";
import { useAuth, visibleSSCFilter } from "@/lib/auth";

//Minor test 3

export type SortOption =
  | "newest_first"
  | "oldest_first"
  | "updated_recent"
  | "updated_oldest";

const SORT_OPTIONS: Array<{
  value: SortOption;
  label: string;
  icon: React.ReactNode;
  group: string;
}> = [
  {
    value: "newest_first",
    label: "Newest first",
    icon: <ArrowDown className="h-3.5 w-3.5" />,
    group: "Created",
  },
  {
    value: "oldest_first",
    label: "Oldest first",
    icon: <ArrowUp className="h-3.5 w-3.5" />,
    group: "Created",
  },
  {
    value: "updated_recent",
    label: "Recently updated",
    icon: <Clock className="h-3.5 w-3.5" />,
    group: "Updated",
  },
  {
    value: "updated_oldest",
    label: "Least recently updated",
    icon: <Clock className="h-3.5 w-3.5" />,
    group: "Updated",
  },
];

const SORT_LABEL: Record<SortOption, string> = {
  newest_first: "Newest first",
  oldest_first: "Oldest first",
  updated_recent: "Recently updated",
  updated_oldest: "Least recently updated",
};

// ── Inline export helpers (copied from ExportButton, self-contained) ──────────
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

async function buildWorkbook(transitions: any[]) {
  const wb = XLSX.utils.book_new();
  const masterRows = transitions.map((t: any, i: number) => ({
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
    "Planned End": fmtDate(t.planned_end_date),
    "Overall Status": t.overall_status ?? "",
    "Current DOI Stage": t.current_doi ?? 1,
    "Last Updated": fmtDate(t.updated_at),
  }));
  const ws1 = XLSX.utils.json_to_sheet(masterRows);
  autoWidth(ws1, masterRows);
  XLSX.utils.book_append_sheet(wb, ws1, "Transitions");

  const doiRows: Record<string, any>[] = [];
  for (const t of transitions) {
    try {
      const stages = await doiService.getAllStages(t.id);
      for (const stage of stages) {
        const total = stage.workflows.length;
        const done = stage.workflows.filter((w: any) => w.is_completed).length;
        doiRows.push({
          "Transition Code": t.transition_code ?? "",
          "Service Area": t.service_area ?? "",
          "DOI Stage": stage.stage_title,
          "Start Date": fmtDate(stage.start_date),
          "End Date": fmtDate(stage.end_date),
          "Workflows Complete": done,
          "Workflows Total": total,
          "Completion %":
            total > 0 ? `${Math.round((done / total) * 100)}%` : "0%",
        });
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
  return wb;
}

// ─────────────────────────────────────────────────────────────────────────────

interface ProjectsToolbarProps {
  query: string;
  onQueryChange: (value: string) => void;
  sscType: SSCType | "ALL";
  onSSCTypeChange: (value: SSCType | "ALL") => void;
  status: string;
  onStatusChange: (value: string) => void;
  sort: SortOption;
  onSortChange: (value: SortOption) => void;
  lockedSSC?: string | null;
  projects: Project[];
  doiStagesCache: Record<number, ApiDOIStage[]>;
}

export function ProjectsToolbar({
  query,
  onQueryChange,
  sscType,
  onSSCTypeChange,
  status,
  onStatusChange,
  sort,
  onSortChange,
  lockedSSC,
  projects,
  doiStagesCache,
}: ProjectsToolbarProps) {
  const { user } = useAuth();
  const scopeFilter = visibleSSCFilter(user?.role);

  const [sortOpen, setSortOpen] = useState(false);
  const [greenDOIOpen, setGreenDOIOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [loadingActive, setLoadingActive] = useState(false);
  const [loadingArch, setLoadingArch] = useState(false);

  const sortRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const greenDOIRef = useRef<HTMLButtonElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node))
        setSortOpen(false);
      if (exportRef.current && !exportRef.current.contains(e.target as Node))
        setExportOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const groups = [...new Set(SORT_OPTIONS.map((o) => o.group))];
  const isDefault = sort === "newest_first";

  const buildFilters = () => {
    const filters: Record<string, string> = {};
    if (scopeFilter !== "ALL") filters.ssc_type = scopeFilter;
    else if (sscType !== "ALL") filters.ssc_type = sscType;
    if (status !== "ALL") filters.status = status;
    if (query.trim()) filters.q = query.trim();
    return filters;
  };

  const handleExportActive = async () => {
    setLoadingActive(true);
    setExportOpen(false);
    try {
      const data = await transitionService.getAll(buildFilters());
      const wb = await buildWorkbook(data);
      const scopeLabel = scopeFilter !== "ALL" ? `_${scopeFilter}` : "";
      XLSX.writeFile(
        wb,
        `PxC_Transitions${scopeLabel}_${new Date().toISOString().split("T")[0]}.xlsx`
      );
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingActive(false);
    }
  };

  const handleExportArchived = async () => {
    setLoadingArch(true);
    setExportOpen(false);
    try {
      const data = await transitionService.getArchived(buildFilters());
      if (!data.length) {
        alert("No archived transitions found.");
        return;
      }
      const wb = await buildWorkbook(data);
      const scopeLabel = scopeFilter !== "ALL" ? `_${scopeFilter}` : "";
      XLSX.writeFile(
        wb,
        `PxC_Archived${scopeLabel}_${new Date().toISOString().split("T")[0]}.xlsx`
      );
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingArch(false);
    }
  };

  return (
    <div className="border-b border-border px-4 py-3 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search projects"
            className="h-10 w-full rounded-2xl border border-border bg-background pl-11 pr-4 text-sm outline-none ring-ring/30 focus:border-ring focus:ring-2"
          />
        </div>

        {/* Right controls — all on one line */}
        <div className="flex items-center gap-2">
          {/* SSC Type */}
          <div className="flex h-10 items-center rounded-2xl border border-border bg-background overflow-hidden">
            <div className="flex items-center justify-center px-3 border-r border-border h-full">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 text-muted-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
            </div>
            {lockedSSC ? (
              <span className="h-full flex items-center px-3 text-sm font-medium text-foreground select-none">
                {lockedSSC}
              </span>
            ) : (
              <select
                value={sscType}
                onChange={(e) =>
                  onSSCTypeChange(e.target.value as SSCType | "ALL")
                }
                className="h-full bg-background px-3 text-sm outline-none border-none appearance-none pr-7 cursor-pointer text-foreground"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "right 8px center",
                }}
              >
                <option value="ALL">All SSC</option>
                <option value="TSSC">TSSC</option>
                <option value="CSSC">CSSC</option>
                <option value="ITSSC">ITSSC</option>
              </select>
            )}
          </div>

          {/* Status */}
          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-10 rounded-2xl border border-border bg-background px-3 text-sm outline-none focus:border-ring appearance-none pr-7 cursor-pointer"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
              backgroundRepeat: "no-repeat",
              backgroundPosition: "right 8px center",
            }}
          >
            <option value="ALL">All statuses</option>
            <option value="Yet to Start">Yet to Start</option>
            <option value="In Process">In Process</option>
            <option value="Hold">Hold</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Completed">Completed</option>
          </select>

          {/* Sort — with Green DOI option inside */}
          <div ref={sortRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setSortOpen((o) => !o);
                setGreenDOIOpen(false);
              }}
              className={cn(
                "flex h-10 items-center gap-2 rounded-2xl border px-3 text-sm transition-colors",
                sortOpen || greenDOIOpen
                  ? "border-ring bg-brand-soft text-brand-deep"
                  : isDefault
                    ? "border-border bg-background text-foreground hover:border-ring/50"
                    : "border-brand/40 bg-brand-soft text-brand-deep"
              )}
            >
              <ArrowUpDown className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline text-xs font-medium">
                {isDefault ? "Sort" : SORT_LABEL[sort]}
              </span>
              {!isDefault && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[9px] font-bold text-white">
                  1
                </span>
              )}
            </button>

            {sortOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-card shadow-elevated animate-fade-in">
                <div className="px-3 py-2 border-b border-border">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Sort transitions
                  </p>
                </div>
                <div className="py-1">
                  {groups.map((group) => (
                    <div key={group}>
                      <div className="px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60">
                        {group}
                      </div>
                      {SORT_OPTIONS.filter((o) => o.group === group).map(
                        (option) => {
                          const selected = sort === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => {
                                onSortChange(option.value);
                                setSortOpen(false);
                              }}
                              className={cn(
                                "flex w-full items-center gap-2.5 px-3 py-2 text-sm transition-colors",
                                selected
                                  ? "bg-brand-soft text-brand-deep font-medium"
                                  : "text-foreground hover:bg-muted/60"
                              )}
                            >
                              <span
                                className={cn(
                                  "shrink-0",
                                  selected
                                    ? "text-brand"
                                    : "text-muted-foreground"
                                )}
                              >
                                {option.icon}
                              </span>
                              <span className="flex-1 text-left">
                                {option.label}
                              </span>
                              {selected && (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-brand" />
                              )}
                            </button>
                          );
                        }
                      )}
                    </div>
                  ))}
                </div>

                {/* ── Green DOI section inside Sort ── */}
                <div className="border-t border-border">
                  <div className="px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60">
                    Overview
                  </div>
                  <button
                    ref={greenDOIRef}
                    type="button"
                    onClick={() => {
                      setSortOpen(false);
                      setGreenDOIOpen((o) => !o);
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-sm transition-colors hover:bg-rag-green/5 text-emerald-700"
                  >
                    <Leaf className="h-3.5 w-3.5 shrink-0 text-rag-green" />
                    <span className="flex-1 text-left font-medium">
                      Green DOI
                    </span>
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-rag-green/20 text-[9px] font-bold text-emerald-700">
                      →
                    </span>
                  </button>
                </div>

                {!isDefault && (
                  <div className="border-t border-border px-3 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSortChange("newest_first");
                        setSortOpen(false);
                      }}
                      className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                    >
                      ✕ Reset to default
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Export — single button with dropdown */}
          <div ref={exportRef} className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((o) => !o)}
              disabled={loadingActive || loadingArch}
              className={cn(
                "flex h-10 items-center gap-2 rounded-2xl border px-3 text-sm font-medium transition-colors",
                exportOpen
                  ? "border-ring bg-brand-soft text-brand-deep"
                  : "border-border bg-background text-foreground hover:border-ring/50"
              )}
            >
              {loadingActive || loadingArch ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4 shrink-0" />
              )}
              <span className="hidden sm:inline text-xs">Export</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform",
                  exportOpen && "rotate-180"
                )}
              />
            </button>

            {exportOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-border bg-card shadow-elevated animate-fade-in">
                <div className="px-3 py-2 border-b border-border">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Export as Excel
                  </p>
                </div>
                <div className="py-1">
                  <button
                    type="button"
                    onClick={handleExportActive}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-foreground hover:bg-muted/60 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <span>Active transitions</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportArchived}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-foreground hover:bg-muted/60 transition-colors"
                  >
                    <Archive className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <span>Archived transitions</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Green DOI panel — portal, anchored to the greenDOIRef button inside Sort */}
      <GreenDOIPanel
        open={greenDOIOpen}
        onClose={() => setGreenDOIOpen(false)}
        projects={projects}
        doiStagesCache={doiStagesCache}
        anchorRef={greenDOIRef}
      />
    </div>
  );
}
