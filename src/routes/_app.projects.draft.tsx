// routes/_app.projects.draft.tsx

import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { BarChart2, Loader2, PlayCircle, Archive } from "lucide-react";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import { DOI_STAGES } from "@/data/doiData";
import { useAuth, canEdit } from "@/lib/auth";

export const Route = createFileRoute("/_app/projects/draft")({
  component: DraftDashboard,
});

function formatDate(value?: string | null) {
  if (!value) return "—";
  const raw = value.includes("T") ? value.split("T")[0] : value;
  const parts = raw.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0].slice(2)}`;
  return raw;
}

const TH =
  "border-r border-white/10 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap";
const TH_CTR =
  "border-r border-white/10 px-3 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap";
const TD =
  "border-r border-border px-3 py-3.5 text-[13px] text-foreground align-middle";
const TD_CTR =
  "border-r border-border px-3 py-3.5 text-[13px] text-foreground align-middle text-center";

// Map current_doi number to stage key
const DOI_STAGE_KEYS = [
  "strategic-planning",
  "budget",
  "operative-planning",
  "execution",
  "monitoring",
];

function DoiBadge({ active, done }: { active: boolean; done: boolean }) {
  return (
    <span
      className={[
        "inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-semibold border",
        active
          ? "border-brand/30 bg-brand-soft text-brand-deep"
          : done
            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
            : "border-border bg-muted text-muted-foreground",
      ].join(" ")}
    >
      {done ? "Done" : active ? "Current" : "Open"}
    </span>
  );
}

function DraftDashboard() {
  const { user } = useAuth();
  const editable = canEdit(user?.role);

  const [transitions, setTransitions] = useState<ApiTransition[]>([]);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState<number | null>(null);
  const [archiving, setArchiving] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const all = await transitionService.getAll({ status: "Hold" });
      setTransitions(all);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleActivate = async (id: number) => {
    setActivating(id);
    try {
      await transitionService.changeStatus(id, "Yet to Start");
      setTransitions((prev) => prev.filter((t) => t.id !== id));
    } catch (e) {
      console.error(e);
    } finally {
      setActivating(null);
    }
  };

  const handleArchive = async (id: number) => {
    setArchiving(id);
    try {
      await transitionService.archive(id);
      setTransitions((prev) => prev.filter((t) => t.id !== id));
    } catch (e) {
      console.error(e);
    } finally {
      setArchiving(null);
    }
  };

  const filtered = transitions.filter((t) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.service_area?.toLowerCase().includes(q) ||
      t.transition_code?.toLowerCase().includes(q) ||
      t.unit?.toLowerCase().includes(q) ||
      t.vertical?.toLowerCase().includes(q) ||
      t.job_position?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Draft Transitions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Transitions on hold. Click Activate to move them to the active
          dashboard.
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search drafts…"
          className="h-9 w-72 rounded-md border border-border bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
        />
        <span className="text-sm text-muted-foreground">
          {filtered.length} draft{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-medium text-foreground">
              No draft transitions
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Transitions with status "Hold" will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full border-collapse"
              style={{
                fontFamily: "'Roboto', system-ui, sans-serif",
                fontSize: 13,
                tableLayout: "auto",
              }}
            >
              <thead>
                <tr className="bg-[#0a7c86] text-white">
                  <th className={`${TH_CTR} w-[44px]`}>No.</th>
                  <th className={`${TH}    w-[72px]`}>Function</th>
                  <th className={`${TH}    w-[64px]`}>Unit</th>
                  <th className={`${TH}    w-[76px]`}>Vertical</th>
                  <th className={`${TH}    w-[180px]`}>Service Area</th>
                  <th className={`${TH}    w-[120px]`}>Job Position</th>
                  <th className={`${TH}    w-[110px]`}>Resp. SSC</th>
                  <th className={`${TH}    w-[110px]`}>Resp. HQ</th>
                  <th className={`${TH_CTR} w-[48px]`}>FTE</th>
                  <th className={`${TH}    w-[100px]`}>Capacity</th>
                  <th className={`${TH_CTR} w-[84px]`}>Start</th>
                  <th className={`${TH_CTR} w-[84px]`}>End</th>
                  {DOI_STAGES.map((s) => (
                    <th key={s.key} className={`${TH_CTR} w-[76px]`}>
                      DOI-{s.stage}
                    </th>
                  ))}
                  <th className={`${TH_CTR} w-[64px]`}>Status</th>
                  <th className={`${TH_CTR} w-[64px]`}>Gantt</th>
                  {editable && (
                    <th className={`${TH_CTR} w-[90px]`}>Activate</th>
                  )}
                  {editable && (
                    <th className="w-[54px] border-l border-white/10 px-3 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.06em]">
                      Arc.
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((t, index) => {
                  const currentDOI = t.current_doi ?? 1;
                  return (
                    <tr
                      key={t.id}
                      className="border-b border-border bg-card align-middle transition-colors hover:bg-muted/20"
                    >
                      <td
                        className={`${TD_CTR} font-medium text-muted-foreground`}
                      >
                        {index + 1}
                      </td>
                      {/* Function — clickable */}
                      <td className={TD}>
                        <Link
                          to="/projects/$id/update"
                          params={{ id: String(t.id) }}
                          className="hover:text-brand transition-colors cursor-pointer"
                        >
                          {t.ssc_type || "—"}
                        </Link>
                      </td>
                      <td className={TD}>
                        <Link
                          to="/projects/$id/update"
                          params={{ id: String(t.id) }}
                          className="hover:text-brand transition-colors cursor-pointer"
                        >
                          {t.unit || "—"}
                        </Link>
                      </td>
                      <td className={TD}>
                        <Link
                          to="/projects/$id/update"
                          params={{ id: String(t.id) }}
                          className="hover:text-brand transition-colors cursor-pointer"
                        >
                          {t.vertical || "—"}
                        </Link>
                      </td>
                      <td className={TD}>
                        <Link
                          to="/projects/$id/update"
                          params={{ id: String(t.id) }}
                          className="hover:text-brand transition-colors cursor-pointer"
                        >
                          {t.service_area || "—"}
                        </Link>
                      </td>
                      <td className={TD}>
                        <Link
                          to="/projects/$id/update"
                          params={{ id: String(t.id) }}
                          className="hover:text-brand transition-colors cursor-pointer"
                        >
                          {t.job_position || "—"}
                        </Link>
                      </td>
                      <td className={TD}>
                        <Link
                          to="/projects/$id/update"
                          params={{ id: String(t.id) }}
                          className="hover:text-brand transition-colors cursor-pointer"
                        >
                          {t.owner_name || "—"}
                        </Link>
                      </td>
                      <td className={TD}>
                        <Link
                          to="/projects/$id/update"
                          params={{ id: String(t.id) }}
                          className="hover:text-brand transition-colors cursor-pointer"
                        >
                          {t.responsible_hq_name || "—"}
                        </Link>
                      </td>
                      <td className={TD_CTR}>
                        <Link
                          to="/projects/$id/update"
                          params={{ id: String(t.id) }}
                          className="hover:text-brand transition-colors cursor-pointer"
                        >
                          {t.required_fte != null && t.required_fte !== 0
                            ? t.required_fte
                            : "—"}
                        </Link>
                      </td>
                      <td className={TD}>
                        <Link
                          to="/projects/$id/update"
                          params={{ id: String(t.id) }}
                          className="hover:text-brand transition-colors cursor-pointer"
                        >
                          {t.capacity_type || "—"}
                        </Link>
                      </td>
                      <td className={TD_CTR}>
                        <Link
                          to="/projects/$id/update"
                          params={{ id: String(t.id) }}
                          className="hover:text-brand transition-colors cursor-pointer"
                        >
                          {formatDate(t.planned_start_date)}
                        </Link>
                      </td>
                      <td className={TD_CTR}>
                        <Link
                          to="/projects/$id/update"
                          params={{ id: String(t.id) }}
                          className="hover:text-brand transition-colors cursor-pointer"
                        >
                          {formatDate(t.planned_end_date)}
                        </Link>
                      </td>

                      {/* DOI columns */}
                      {DOI_STAGES.map((s) => {
                        const active = currentDOI === s.stage;
                        const done = currentDOI > s.stage;
                        return (
                          <td
                            key={s.key}
                            className="border-r border-border px-1.5 py-3.5 text-center"
                          >
                            <Link
                              to="/projects/$id/update"
                              params={{ id: String(t.id) }}
                            >
                              <DoiBadge active={active} done={done} />
                            </Link>
                          </td>
                        );
                      })}

                      {/* Status */}
                      <td className={TD_CTR}>
                        <span className="inline-flex items-center rounded-full border border-rag-amber/40 bg-rag-amber/10 px-2 py-0.5 text-[10px] font-semibold text-rag-amber">
                          Hold
                        </span>
                      </td>

                      {/* Gantt */}
                      <td className={TD_CTR}>
                        <Link
                          to="/projects/$id"
                          params={{ id: String(t.id) }}
                          className="inline-flex items-center justify-center rounded-md p-1 text-brand transition-colors hover:bg-brand-soft"
                          title="View Gantt chart"
                        >
                          <BarChart2 className="h-3.5 w-3.5" />
                        </Link>
                      </td>

                      {/* Activate */}
                      {editable && (
                        <td className="border-r border-border px-2 py-3.5 text-center align-middle">
                          <button
                            type="button"
                            onClick={() => handleActivate(t.id)}
                            disabled={activating === t.id}
                            className="inline-flex items-center gap-1 rounded-md border border-brand/30 bg-brand-soft px-2 py-1 text-[11px] font-semibold text-brand-deep transition-colors hover:bg-brand hover:text-white disabled:opacity-50"
                            title="Move to active dashboard"
                          >
                            {activating === t.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <PlayCircle className="h-3 w-3" />
                            )}
                            Activate
                          </button>
                        </td>
                      )}

                      {/* Archive */}
                      {editable && (
                        <td className="border-l border-border px-3 py-3.5 text-center align-middle">
                          <button
                            type="button"
                            onClick={() => handleArchive(t.id)}
                            disabled={archiving === t.id}
                            className="inline-flex items-center justify-center rounded-md p-1 text-muted-foreground transition-colors hover:bg-rag-amber/10 hover:text-rag-amber"
                            title="Archive transition"
                          >
                            {archiving === t.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Archive className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
