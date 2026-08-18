import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X, TrendingUp, CheckCircle2, ChevronRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import type { ApiDOIStage } from "@/services/doiService";
import type { Project } from "@/data/mock";

type RagValue = "green" | "amber" | "red" | null;

const DOI_LABELS: Record<string, string> = {
  "strategic-planning": "D1",
  budget: "D2",
  "operative-planning": "D3",
  execution: "D4",
  monitoring: "D5",
};

const DOI_KEYS = [
  "strategic-planning",
  "budget",
  "operative-planning",
  "execution",
  "monitoring",
];

type ViewMode = "doi" | "workflow";

interface TransitionDOISummary {
  project: Project;
  stageBadges: Record<string, RagValue>;
  workflowCounts: Record<string, { green: number; total: number }>;
  greenDOICount: number;
  greenWorkflowCount: number;
  totalWorkflowCount: number;
}

function buildSummaries(
  projects: Project[],
  doiStagesCache: Record<number, ApiDOIStage[]>,
): TransitionDOISummary[] {
  return projects.map((project) => {
    const apiId = Number(project.id);
    const stages = doiStagesCache[apiId] ?? [];

    const stageBadges: Record<string, RagValue> = {};
    const workflowCounts: Record<string, { green: number; total: number }> = {};
    let greenDOICount = 0;
    let greenWorkflowCount = 0;
    let totalWorkflowCount = 0;

    for (const stageKey of DOI_KEYS) {
      const stage = stages.find((s) => s.stage_key === stageKey);
      const badge = (stage?.badge_color as RagValue) ?? null;
      stageBadges[stageKey] = badge;
      if (badge === "green") greenDOICount++;

      const wfs = stage?.workflows ?? [];
      const green = wfs.filter(
        (w) => (w.tick_color as RagValue) === "green",
      ).length;
      workflowCounts[stageKey] = { green, total: wfs.length };
      greenWorkflowCount += green;
      totalWorkflowCount += wfs.length;
    }

    return {
      project,
      stageBadges,
      workflowCounts,
      greenDOICount,
      greenWorkflowCount,
      totalWorkflowCount,
    };
  });
}

// Green dot — only renders for green, empty circle for null
function GreenDot({ isGreen }: { isGreen: boolean }) {
  if (isGreen) {
    return (
      <span
        className="inline-block h-3 w-3 shrink-0 rounded-full"
        style={{
          backgroundColor: "#96be0d",
          border: "2px solid #7fa50b",
          boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
        }}
      />
    );
  }
  return (
    <span
      className="inline-block h-3 w-3 shrink-0 rounded-full"
      style={{ backgroundColor: "white", border: "2px solid #e5e7eb" }}
    />
  );
}

// Mini green progress bar
function MiniBar({ value, total }: { value: number; total: number }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex flex-col gap-0.5">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-rag-green transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[9px] tabular-nums text-muted-foreground text-center">
        {value}/{total}
      </span>
    </div>
  );
}

interface GreenDOIPanelProps {
  open: boolean;
  onClose: () => void;
  projects: Project[];
  doiStagesCache: Record<number, ApiDOIStage[]>;
  anchorRef: React.RefObject<HTMLButtonElement | null>;
}

export function GreenDOIPanel({
  open,
  onClose,
  projects,
  doiStagesCache,
  anchorRef,
}: GreenDOIPanelProps) {
  const [mode, setMode] = useState<ViewMode>("doi");
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Store position ONCE when panel opens — never recalculate on mode toggle.
  // The Sort dropdown closes before the panel renders, so anchorRef.current
  // would return zeroes if we read it during render instead of on open.
  const [panelPos, setPanelPos] = useState<{
    top: number;
    left: number;
    maxH: number;
  } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) {
      setPanelPos(null);
      return;
    }

    const PANEL_W = 360;
    const PANEL_H = 520;
    const rect = anchorRef.current?.getBoundingClientRect();
    const vpH = window.innerHeight;
    const vpW = window.innerWidth;
    const left = rect
      ? Math.max(8, Math.min(rect.left, vpW - PANEL_W - 8))
      : 100;
    const spaceBelow = rect ? vpH - rect.bottom - 8 : 0;
    const top = rect
      ? spaceBelow > 200
        ? rect.bottom + 6
        : Math.max(8, rect.top - PANEL_H - 6)
      : 120;
    const maxH = Math.min(PANEL_H, vpH - top - 8);

    setPanelPos({ top, left, maxH });
    // Position is captured once per open. `anchorRef` is a ref, so its identity
    // is stable and it is deliberately not a dependency — re-running on mode
    // toggle would re-measure an anchor that has since been unmounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node))
        onClose();
    };
    const t = setTimeout(
      () => document.addEventListener("mousedown", handler),
      50,
    );
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", handler);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!mounted || !open || !panelPos) return null;

  const { top, left, maxH } = panelPos;

  const summaries = buildSummaries(projects, doiStagesCache);
  const sorted = [...summaries].sort((a, b) =>
    mode === "doi"
      ? b.greenDOICount - a.greenDOICount
      : b.greenWorkflowCount - a.greenWorkflowCount,
  );

  const totalGreenDOI = summaries.reduce((s, t) => s + t.greenDOICount, 0);
  const totalDOI = summaries.length * 5;
  const totalGreenWorkflow = summaries.reduce(
    (s, t) => s + t.greenWorkflowCount,
    0,
  );
  const totalWorkflow = summaries.reduce((s, t) => s + t.totalWorkflowCount, 0);

  return createPortal(
    <div
      ref={panelRef}
      style={{
        position: "fixed",
        top,
        left,
        width: 360,
        maxHeight: maxH,
        zIndex: 9999,
      }}
      className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_40px_rgba(0,0,0,0.18),0_2px_8px_rgba(0,0,0,0.08)] animate-fade-in"
    >
      {/* ── Header ───────────────────────────────────────────────── */}
      <div className="shrink-0 bg-[#0a7c86] px-4 pt-3 pb-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-rag-green/20">
              <TrendingUp className="h-3 w-3 text-rag-green" />
            </div>
            <span className="text-[13px] font-semibold text-white">
              Green DOI Overview
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded-full text-white/60 hover:bg-white/20 hover:text-white transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* DOI / WORKFLOW toggle cards */}
        <div className="flex items-stretch gap-2">
          <button
            type="button"
            onClick={() => setMode("doi")}
            className={cn(
              "flex flex-1 items-center gap-3 rounded-xl border px-3 py-2 transition-all duration-150",
              mode === "doi"
                ? "border-rag-green/50 bg-rag-green/15"
                : "border-white/10 bg-white/5 hover:bg-white/10",
            )}
          >
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-white/70">
                  DOI
                </span>
                {mode === "doi" && (
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rag-green text-[8px] font-bold text-white">
                    ✓
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xl font-bold tabular-nums text-rag-green leading-none">
                  {totalGreenDOI}
                </span>
                <span className="text-[10px] text-white/50">/ {totalDOI}</span>
              </div>
              <span className="text-[8px] text-white/40 uppercase tracking-wider mt-0.5">
                stages green
              </span>
            </div>
          </button>

          <div className="w-px bg-white/10 my-1" />

          <button
            type="button"
            onClick={() => setMode("workflow")}
            className={cn(
              "flex flex-1 items-center gap-3 rounded-xl border px-3 py-2 transition-all duration-150",
              mode === "workflow"
                ? "border-rag-green/50 bg-rag-green/15"
                : "border-white/10 bg-white/5 hover:bg-white/10",
            )}
          >
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-white/70">
                  WORKFLOW
                </span>
                {mode === "workflow" && (
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rag-green text-[8px] font-bold text-white">
                    ✓
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xl font-bold tabular-nums text-rag-green leading-none">
                  {totalGreenWorkflow}
                </span>
                <span className="text-[10px] text-white/50">
                  / {totalWorkflow}
                </span>
              </div>
              <span className="text-[8px] text-white/40 uppercase tracking-wider mt-0.5">
                workflows green
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* ── Sub-header ───────────────────────────────────────────── */}
      <div className="shrink-0 border-b border-border bg-surface px-4 py-1.5 flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {projects.length} transition{projects.length !== 1 ? "s" : ""} · most
          green first
        </span>
        <span className="text-[10px] text-rag-green font-semibold">
          {totalDOI > 0 ? Math.round((totalGreenDOI / totalDOI) * 100) : 0}%
          complete
        </span>
      </div>

      {/* ── Scrollable list ───────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto divide-y divide-border">
        {sorted.map(
          ({
            project,
            stageBadges,
            workflowCounts,
            greenDOICount,
            greenWorkflowCount,
            totalWorkflowCount,
          }) => (
            <div
              key={project.id}
              className="px-4 py-2.5 hover:bg-muted/30 transition-colors"
            >
              {/* Row header */}
              <div className="flex items-center justify-between mb-1.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-muted-foreground tabular-nums shrink-0">
                      {project.transitionCode || `#${project.id}`}
                    </span>
                    <span className="truncate text-[12px] font-semibold text-foreground">
                      {project.serviceArea || project.jobPosition || "—"}
                    </span>
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {project.sscType} · {project.unit || "—"}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  <span
                    className={cn(
                      "flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                      mode === "doi"
                        ? greenDOICount === 5
                          ? "border-rag-green/30 bg-rag-green/10 text-emerald-700"
                          : greenDOICount > 0
                            ? "border-brand/20 bg-brand-soft text-brand-deep"
                            : "border-border bg-muted text-muted-foreground"
                        : greenWorkflowCount === totalWorkflowCount &&
                            totalWorkflowCount > 0
                          ? "border-rag-green/30 bg-rag-green/10 text-emerald-700"
                          : greenWorkflowCount > 0
                            ? "border-brand/20 bg-brand-soft text-brand-deep"
                            : "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    {mode === "doi" ? (
                      <>
                        {greenDOICount === 5 && (
                          <CheckCircle2 className="h-2.5 w-2.5" />
                        )}
                        {greenDOICount}/5
                      </>
                    ) : (
                      <>
                        {greenWorkflowCount === totalWorkflowCount &&
                          totalWorkflowCount > 0 && (
                            <CheckCircle2 className="h-2.5 w-2.5" />
                          )}
                        {greenWorkflowCount}/{totalWorkflowCount}
                      </>
                    )}
                  </span>
                  <Link
                    to="/projects/$id"
                    params={{ id: project.id }}
                    className="flex h-5 w-5 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-brand-soft hover:text-brand-deep hover:border-brand/30 transition-colors"
                  >
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              {/* DOI dots (green only) or workflow bars */}
              {mode === "doi" ? (
                <div className="flex items-center gap-2">
                  {DOI_KEYS.map((key) => (
                    <div
                      key={key}
                      className="flex flex-col items-center gap-0.5"
                    >
                      <GreenDot isGreen={stageBadges[key] === "green"} />
                      <span className="text-[8px] text-muted-foreground/50 tabular-nums">
                        {DOI_LABELS[key]}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-5 gap-1.5">
                  {DOI_KEYS.map((key) => {
                    const { green, total } = workflowCounts[key];
                    return (
                      <div key={key} className="flex flex-col gap-0.5">
                        <span className="text-[8px] font-medium text-muted-foreground/60 text-center">
                          {DOI_LABELS[key]}
                        </span>
                        <MiniBar value={green} total={total} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ),
        )}

        {sorted.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
            <TrendingUp className="h-7 w-7 mb-2 opacity-30" />
            <p className="text-sm font-medium">No transitions found</p>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

//test
