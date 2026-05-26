import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import {
  ArrowLeft,
  Edit3,
  Loader2,
  Plus,
  Pencil,
  CheckCircle2,
  X,
  Save,
} from "lucide-react";
import { Button, Card, CardHeader } from "@/components/ui-kit";
import { DOIPanel } from "@/components/DOIPanel";
import { UpdateProjectPanel } from "@/components/UpdateProjectPanel";
import { ExportButton } from "@/components/ExportButton";
import { cn } from "@/lib/utils";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import { useAuth, canEdit } from "@/lib/auth";

export const Route = createFileRoute("/_app/projects/$id")({
  component: ProjectDetail,
});

// ── Log entry type ───────────────────────────────────────────
interface LogEntry {
  id: string;
  authorName: string;
  date: string; // ISO date string
  content: string;
}

function parseLogs(raw: string | null | undefined): LogEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as LogEntry[];
    // fallback: plain text from old format → single legacy entry
    return [{ id: "legacy", authorName: "—", date: "", content: raw }];
  } catch {
    if (raw.trim()) {
      return [{ id: "legacy", authorName: "—", date: "", content: raw }];
    }
    return [];
  }
}

function serializeLogs(logs: LogEntry[]): string {
  return JSON.stringify(logs);
}

function formatLogDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ── Log Card ─────────────────────────────────────────────────
function LogCard({
  title,
  accentDot,
  logs,
  canAddEdit,
  authorName,
  onSave,
}: {
  title: string;
  accentDot: string;
  logs: LogEntry[];
  canAddEdit: boolean;
  authorName: string;
  onSave: (logs: LogEntry[]) => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [addingNew, setAddingNew] = useState(false);
  const [newContent, setNewContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAnim, setSavedAnim] = useState(false);

  const handleAdd = async () => {
    if (!newContent.trim()) return;
    const entry: LogEntry = {
      id: Date.now().toString(),
      authorName,
      date: new Date().toISOString(),
      content: newContent.trim(),
    };
    const updated = [entry, ...logs];
    setSaving(true);
    try {
      await onSave(updated);
      setNewContent("");
      setAddingNew(false);
      setSavedAnim(true);
      setTimeout(() => setSavedAnim(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (id: string) => {
    if (!editContent.trim()) return;
    const updated = logs.map((l) =>
      l.id === id ? { ...l, content: editContent.trim() } : l
    );
    setSaving(true);
    try {
      await onSave(updated);
      setEditingId(null);
      setSavedAnim(true);
      setTimeout(() => setSavedAnim(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            className={cn("h-2.5 w-2.5 rounded-full shrink-0", accentDot)}
          />
          <h3 className="text-sm font-semibold">{title}</h3>
        </div>
        <div className="flex items-center gap-1.5">
          {savedAnim && (
            <span className="flex items-center gap-1 text-xs text-rag-green animate-fade-in">
              <CheckCircle2 className="h-3 w-3" /> Saved
            </span>
          )}
          {canAddEdit && !addingNew && (
            <button
              onClick={() => setAddingNew(true)}
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium hover:bg-muted transition-colors"
            >
              <Plus className="h-3 w-3" /> Add Log
            </button>
          )}
        </div>
      </div>

      {/* Add new log input */}
      {addingNew && (
        <div className="border-b border-border bg-surface px-4 py-3">
          <textarea
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Write your log entry…"
            rows={3}
            autoFocus
            className="w-full resize-none rounded-md border border-border bg-card px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors"
          />
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              onClick={() => {
                setAddingNew(false);
                setNewContent("");
              }}
              className="rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <Button
              size="sm"
              onClick={handleAdd}
              disabled={saving || !newContent.trim()}
            >
              {saving ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Save className="h-3 w-3" />
              )}
              Save
            </Button>
          </div>
        </div>
      )}

      {/* Log scroll area */}
      <div className="flex-1 overflow-y-auto max-h-64 divide-y divide-border">
        {logs.length === 0 && (
          <div className="flex items-center justify-center py-10 text-xs italic text-muted-foreground/50">
            No logs yet.
          </div>
        )}
        {logs.map((entry) => (
          <div key={entry.id} className="px-4 py-3">
            {/* Entry header */}
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-foreground">
                  {entry.authorName || "—"}
                </span>
                {entry.date && (
                  <>
                    <span className="text-muted-foreground/40 text-[10px]">
                      ·
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatLogDate(entry.date)}
                    </span>
                  </>
                )}
              </div>
              {/* Edit pencil — only for TRANSITION_OWNER, only on entry header */}
              {canAddEdit && editingId !== entry.id && (
                <button
                  onClick={() => {
                    setEditingId(entry.id);
                    setEditContent(entry.content);
                  }}
                  className="rounded p-0.5 text-muted-foreground/40 hover:text-muted-foreground hover:bg-muted transition-colors"
                  title="Edit this log"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
              {canAddEdit && editingId === entry.id && (
                <button
                  onClick={() => setEditingId(null)}
                  className="rounded p-0.5 text-muted-foreground/40 hover:text-muted-foreground hover:bg-muted transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Divider */}
            <div className="mb-2 border-t border-border/60" />

            {/* Content or edit textarea */}
            {editingId === entry.id ? (
              <div>
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  rows={3}
                  autoFocus
                  className="w-full resize-none rounded-md border border-border bg-card px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors"
                />
                <div className="mt-1.5 flex justify-end gap-2">
                  <button
                    onClick={() => setEditingId(null)}
                    className="rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                  <Button
                    size="sm"
                    onClick={() => handleEdit(entry.id)}
                    disabled={saving || !editContent.trim()}
                  >
                    {saving ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Save className="h-3 w-3" />
                    )}
                    Save
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                {entry.content}
              </p>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

// ── Helpers ───────────────────────────────────────────────────
function fmtDate(value?: string | null) {
  if (!value) return "—";
  return value.includes("T") ? value.split("T")[0] : value;
}

function mapToProject(t: ApiTransition, doiStages: ApiDOIStage[]) {
  const workPackages = doiStages.flatMap((stage) =>
    stage.workflows.map((wf) => ({
      name: wf.workflow_label,
      start: stageStartMonth(stage),
      end: stageEndMonth(stage),
      progress: wf.is_completed ? 100 : 0,
      status: (wf.is_completed ? "green" : "white") as
        | "green"
        | "white"
        | "amber"
        | "red",
    }))
  );
  return {
    id: String(t.id),
    apiId: t.id,
    unit: t.unit ?? "",
    vertical: t.vertical ?? "",
    serviceArea: t.service_area ?? "",
    jobPosition: t.job_position ?? "",
    sscType: t.ssc_type as any,
    requiredFTE: t.required_fte ?? 0,
    capacityType: (t.capacity_type ?? "") as any,
    overallStatus: (t.overall_status ?? "Yet to Start") as any,
    currentDOI: t.current_doi ?? 1,
    rag: (t.rag_status ?? "Green") as any,
    plannedStart: t.planned_start_date ?? "",
    plannedEnd: t.planned_end_date ?? "",
    cutoverDate: "",
    hypercareStart: "",
    hypercareEnd: "",
    ownerId: "",
    supportId: "",
    responsibleSSC: t.owner_name ?? "",
    responsibleHQ: t.responsible_hq_name ?? "",
    lastUpdated: t.updated_at ?? "",
    workPackages,
    resultsText: t.results_text ?? "",
    nextStepsText: t.next_steps_text ?? "",
    criticalPointsText: t.critical_points_text ?? "",
    results: t.results_text ? t.results_text.split("\n").filter(Boolean) : [],
    nextSteps: t.next_steps_text
      ? t.next_steps_text.split("\n").filter(Boolean)
      : [],
    criticalPoints: t.critical_points_text
      ? t.critical_points_text.split("\n").filter(Boolean)
      : [],
  };
}

function stageStartMonth(stage: ApiDOIStage): number {
  if (!stage.start_date) return 0;
  return new Date(stage.start_date).getMonth();
}
function stageEndMonth(stage: ApiDOIStage): number {
  if (!stage.end_date) return stageStartMonth(stage) + 1;
  return Math.min(new Date(stage.end_date).getMonth() + 1, 12);
}

function makeInitials(name: string): string {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

// ── Main page ─────────────────────────────────────────────────
function ProjectDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const isTransitionOwner = user?.role === "TRANSITION_OWNER";
  const editable = canEdit(user?.role);

  const [updateOpen, setUpdateOpen] = useState(false);
  const [transition, setTransition] = useState<ApiTransition | null>(null);
  const [doiStages, setDoiStages] = useState<ApiDOIStage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [t, stages] = await Promise.all([
        transitionService.getOne(id),
        doiService.getAllStages(id),
      ]);
      setTransition(t);
      setDoiStages(stages);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading)
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );

  if (error || !transition)
    return (
      <div className="rounded-xl border border-border bg-card p-12 text-center">
        <h2 className="text-lg font-semibold">Project not found</h2>
        <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        <Link
          to="/projects"
          className="mt-3 inline-flex items-center gap-1 text-sm text-brand-deep hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to projects
        </Link>
      </div>
    );

  const project = mapToProject(transition, doiStages);
  const authorName = user?.name ?? "Unknown";

  const saveLogs = async (
    field: "results_text" | "next_steps_text" | "critical_points_text",
    logs: LogEntry[]
  ) => {
    const serialized = serializeLogs(logs);
    await transitionService.update(transition.id, { [field]: serialized });
    setTransition((prev) => (prev ? { ...prev, [field]: serialized } : prev));
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> All Projects
            </Link>
            <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
              {project.serviceArea || transition.service_title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {transition.transition_code} · {project.jobPosition} ·{" "}
              {project.unit} → SSC India
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ExportButton singleTransition={transition} variant="project" />
            {editable && (
              <Button size="sm" onClick={() => setUpdateOpen(true)}>
                <Edit3 className="h-4 w-4" /> Update
              </Button>
            )}
          </div>
        </div>

        {/* Info grid */}
        <Card>
          <div className="overflow-x-auto">
            <div className="min-w-[1400px]">
              <div
                className="grid gap-px overflow-hidden rounded-xl bg-border"
                style={{
                  gridTemplateColumns:
                    "72px 110px 130px 180px 170px 150px 150px 110px 230px 150px 150px 130px",
                }}
              >
                {[
                  ["S. No", String(transition.id)],
                  ["Unit", project.unit],
                  ["Vertical", project.vertical],
                  ["Service Area", project.serviceArea],
                  ["Job position", project.jobPosition],
                  ["Responsible SSC", project.responsibleSSC],
                  ["Responsible HQ", project.responsibleHQ],
                  ["Required FTE", String(project.requiredFTE || "—")],
                  ["New capacity / relocation from HQ", project.capacityType],
                  ["Planned Start", fmtDate(project.plannedStart)],
                  ["Planned End", fmtDate(project.plannedEnd)],
                  ["Status", project.overallStatus],
                ].map(([label, value]) => (
                  <div key={label} className="bg-card p-4">
                    <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {label}
                    </div>
                    <div className="mt-1 text-sm font-semibold break-words">
                      {value || "—"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* DOI Panel */}
        <DOIPanel project={project} doiStages={doiStages} onRefresh={load} />

        {/* Narrative Log Cards */}
        <div className="grid gap-4 lg:grid-cols-3">
          <LogCard
            title="Results since last update"
            accentDot="bg-rag-green"
            logs={parseLogs(transition.results_text)}
            canAddEdit={isTransitionOwner}
            authorName={authorName}
            onSave={(logs) => saveLogs("results_text", logs)}
          />
          <LogCard
            title="Next steps until next update"
            accentDot="bg-teal"
            logs={parseLogs(transition.next_steps_text)}
            canAddEdit={isTransitionOwner}
            authorName={authorName}
            onSave={(logs) => saveLogs("next_steps_text", logs)}
          />
          <LogCard
            title="Critical open points & decisions"
            accentDot="bg-rag-red"
            logs={parseLogs(transition.critical_points_text)}
            canAddEdit={isTransitionOwner}
            authorName={authorName}
            onSave={(logs) => saveLogs("critical_points_text", logs)}
          />
        </div>

        {/* Team & Key Dates */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="Team" />
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              <Person
                label="Transition Owner"
                name={project.responsibleSSC}
                initials={makeInitials(project.responsibleSSC)}
              />
              <Person
                label="Responsible HQ"
                name={project.responsibleHQ}
                initials={makeInitials(project.responsibleHQ)}
              />
            </div>
          </Card>
          <Card>
            <CardHeader title="Key Dates" />
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              <DateBox
                label="Planned Start"
                date={fmtDate(project.plannedStart)}
              />
              <DateBox label="Planned End" date={fmtDate(project.plannedEnd)} />
            </div>
          </Card>
        </div>
      </div>

      {editable && (
        <UpdateProjectPanel
          project={{
            ...project,
            results: project.results,
            nextSteps: project.nextSteps,
            criticalPoints: project.criticalPoints,
          }}
          open={updateOpen}
          onClose={() => setUpdateOpen(false)}
          onSave={async (updated) => {
            await transitionService.update(transition.id, {
              overall_status: updated.overallStatus,
              planned_start_date: updated.plannedStart,
              responsible_hq_name: updated.responsibleHQ,
              results_text: Array.isArray(updated.results)
                ? updated.results.join("\n")
                : (updated.results ?? ""),
              next_steps_text: Array.isArray(updated.nextSteps)
                ? updated.nextSteps.join("\n")
                : (updated.nextSteps ?? ""),
              critical_points_text: Array.isArray(updated.criticalPoints)
                ? updated.criticalPoints.join("\n")
                : (updated.criticalPoints ?? ""),
            });
            await load();
          }}
        />
      )}
    </>
  );
}

function Person({
  label,
  name,
  initials,
}: {
  label: string;
  name: string;
  initials: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-hero text-xs font-semibold text-brand-foreground">
          {initials}
        </div>
        <div className="font-semibold">{name || "—"}</div>
      </div>
    </div>
  );
}

function DateBox({ label, date }: { label: string; date: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-2 text-sm font-semibold">{date || "—"}</div>
    </div>
  );
}
