import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  ArrowLeft,
  Edit3,
  Loader2,
  Bold,
  Italic,
  Palette,
  Save,
  Pencil,
  CheckCircle2,
} from "lucide-react";
import { Button, Card, CardHeader } from "@/components/ui-kit";
import { DOIPanel } from "@/components/DOIPanel";
import { UpdateProjectPanel } from "@/components/UpdateProjectPanel";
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
    cutoverDate: t.cutover_date ?? "",
    hypercareStart: t.hypercare_start_date ?? "",
    hypercareEnd: t.hypercare_end_date ?? "",
    ownerId: "",
    supportId: "",
    responsibleSSC: t.owner_name ?? "",
    responsibleHQ: t.responsible_hq_name ?? "",
    lastUpdated: t.updated_at ?? "",
    workPackages,
    // Store raw text from DB — single source of truth
    resultsText: t.results_text ?? "",
    nextStepsText: t.next_steps_text ?? "",
    criticalPointsText: t.critical_points_text ?? "",
    // Keep array versions for UpdateProjectPanel compatibility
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

const COLORS = [
  { label: "Default", value: "inherit" },
  { label: "Red", value: "#c0392b" },
  { label: "Amber", value: "#d97706" },
  { label: "Green", value: "#16a34a" },
  { label: "Blue", value: "#2563eb" },
  { label: "Purple", value: "#7c3aed" },
  { label: "Gray", value: "#6b7280" },
];

function NarrativeEditor({
  title,
  accentDot,
  htmlContent,
  onSave,
  editable,
}: {
  title: string;
  accentDot: string;
  htmlContent: string;
  onSave: (html: string) => Promise<void>;
  editable: boolean;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAnim, setSavedAnim] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);

  const isEmpty = !htmlContent || htmlContent.trim() === "";

  // Sync editor content whenever htmlContent prop changes (e.g. after UpdatePanel saves)
  useEffect(() => {
    if (editorRef.current && !editing) {
      editorRef.current.innerHTML = htmlContent;
    }
  }, [htmlContent, editing]);

  const exec = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
  };

  const handleStartEdit = () => {
    setEditing(true);
    setTimeout(() => {
      editorRef.current?.focus();
      const range = document.createRange();
      const sel = window.getSelection();
      if (editorRef.current) {
        range.selectNodeContents(editorRef.current);
        range.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    }, 50);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const html = editorRef.current?.innerHTML ?? "";
      await onSave(html);
      setEditing(false);
      setSavedAnim(true);
      setTimeout(() => setSavedAnim(false), 2000);
    } catch (e) {
      console.error("Narrative save failed", e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2">
          <span className={cn("h-2.5 w-2.5 rounded-full", accentDot)} />
          <h3 className="text-sm font-semibold">{title}</h3>
        </div>
        {editable && (
          <div className="flex items-center gap-1.5">
            {savedAnim && (
              <span className="flex items-center gap-1 text-xs text-rag-green animate-fade-in">
                <CheckCircle2 className="h-3.5 w-3.5" /> Saved
              </span>
            )}
            {editing ? (
              <Button size="sm" onClick={handleSave} disabled={saving}>
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving…" : "Save"}
              </Button>
            ) : (
              <button
                onClick={handleStartEdit}
                className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
              >
                <Pencil className="h-3 w-3" />
                {isEmpty ? "Add notes" : "Edit"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Toolbar */}
      {editing && (
        <div className="flex items-center gap-1 border-b border-border bg-surface px-3 py-1.5">
          <ToolbarBtn onClick={() => exec("bold")} title="Bold">
            <Bold className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn onClick={() => exec("italic")} title="Italic">
            <Italic className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <div className="relative">
            <ToolbarBtn
              onClick={() => setColorOpen((o) => !o)}
              title="Text color"
            >
              <Palette className="h-3.5 w-3.5" />
            </ToolbarBtn>
            {colorOpen && (
              <div className="absolute left-0 top-8 z-20 flex gap-1.5 rounded-lg border border-border bg-popover p-2 shadow-elevated">
                {COLORS.map((c) => (
                  <button
                    key={c.value}
                    title={c.label}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      exec("foreColor", c.value);
                      setColorOpen(false);
                    }}
                    className="h-5 w-5 rounded-full border border-border transition-transform hover:scale-110"
                    style={{
                      background:
                        c.value === "inherit"
                          ? "var(--color-foreground)"
                          : c.value,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
          <span className="ml-auto text-[10px] text-muted-foreground">
            Select text then apply formatting
          </span>
        </div>
      )}

      {/* Content area */}
      <div className="relative flex-1 min-h-[100px] px-5 py-4">
        {isEmpty && !editing && editable && (
          <button
            onClick={handleStartEdit}
            className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground/50 italic hover:text-muted-foreground transition-colors"
          >
            Click here to add notes…
          </button>
        )}
        {isEmpty && !editing && !editable && (
          <p className="text-xs italic text-muted-foreground">
            No content yet.
          </p>
        )}
        <div
          ref={editorRef}
          contentEditable={editing}
          suppressContentEditableWarning
          spellCheck
          className={cn(
            "min-h-[60px] text-sm leading-relaxed outline-none",
            editing ? "cursor-text" : "cursor-default select-text",
            isEmpty && !editing ? "opacity-0 pointer-events-none" : ""
          )}
        />
      </div>
    </Card>
  );
}

function ToolbarBtn({
  onClick,
  title,
  children,
}: {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
      title={title}
      className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
    >
      {children}
    </button>
  );
}

function ProjectDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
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
      setError(e instanceof Error ? e.message : "Failed to load transition.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  if (error || !transition) {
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
  }

  const project = mapToProject(transition, doiStages);

  // Save a single narrative field directly — updates both DB and local state
  const saveNarrative = async (
    field: "results_text" | "next_steps_text" | "critical_points_text",
    html: string
  ) => {
    await transitionService.update(transition.id, { [field]: html });
    // Update local transition state so NarrativeEditors re-sync without full reload
    setTransition((prev) => (prev ? { ...prev, [field]: html } : prev));
  };

  // Called by UpdateProjectPanel after it saves — full reload to sync everything
  const handleUpdatePanelSave = async (updated: any) => {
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
    // Full reload so all UI reflects DB state
    await load();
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
          {editable && (
            <Button size="sm" onClick={() => setUpdateOpen(true)}>
              <Edit3 className="h-4 w-4" /> Update
            </Button>
          )}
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
                  ["Planned Start at SSC", project.plannedStart],
                  [
                    "End date of SSC",
                    project.hypercareEnd || project.cutoverDate || "—",
                  ],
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

        {/* Narrative editors — inline rich text, save directly to DB */}
        <div className="grid gap-4 lg:grid-cols-3">
          <NarrativeEditor
            title="Results since last update"
            accentDot="bg-rag-green"
            htmlContent={transition.results_text ?? ""}
            editable={editable}
            onSave={(html) => saveNarrative("results_text", html)}
          />
          <NarrativeEditor
            title="Next steps until next update"
            accentDot="bg-teal"
            htmlContent={transition.next_steps_text ?? ""}
            editable={editable}
            onSave={(html) => saveNarrative("next_steps_text", html)}
          />
          <NarrativeEditor
            title="Critical open points & decisions"
            accentDot="bg-rag-red"
            htmlContent={transition.critical_points_text ?? ""}
            editable={editable}
            onSave={(html) => saveNarrative("critical_points_text", html)}
          />
        </div>

        {/* Team & Dates */}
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
                label="Planned Start at SSC"
                date={project.plannedStart}
              />
              <DateBox label="Cutover" date={project.cutoverDate} />
              <DateBox label="Hypercare Start" date={project.hypercareStart} />
              <DateBox label="Hypercare End" date={project.hypercareEnd} />
            </div>
          </Card>
        </div>
      </div>

      {editable && (
        <UpdateProjectPanel
          project={{
            ...project,
            // Pass raw text strings so UpdatePanel can populate its textareas
            results: project.results,
            nextSteps: project.nextSteps,
            criticalPoints: project.criticalPoints,
          }}
          open={updateOpen}
          onClose={() => setUpdateOpen(false)}
          onSave={handleUpdatePanelSave}
        />
      )}
    </>
  );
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
