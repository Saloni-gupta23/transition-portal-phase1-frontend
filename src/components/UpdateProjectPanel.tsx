import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Save, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui-kit";
import { cn } from "@/lib/utils";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import { DOI_STAGES } from "@/data/doiData";

const OVERALL_STATUSES = [
  "Yet to Start",
  "In Process",
  "Hold",
  "Cut Over",
] as const;

const INPUT =
  "h-9 w-full rounded-md border border-border bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors";
const SELECT =
  "h-9 w-full rounded-md border border-border bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors";
const TEXTAREA =
  "w-full rounded-md border border-border bg-card px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 resize-none transition-colors";

interface EditState {
  overallStatus: string;
  plannedStart: string;
  responsibleHQ: string;
  results: string;
  nextSteps: string;
  criticalPoints: string;
}

interface UpdateProjectPanelProps {
  project: {
    id: string;
    apiId: number;
    serviceArea: string;
    overallStatus: string;
    plannedStart: string;
    responsibleSSC: string;
    responsibleHQ: string;
    results: string[];
    nextSteps: string[];
    criticalPoints: string[];
    [key: string]: any;
  };
  open: boolean;
  onClose: () => void;
  onSave?: (updated: Partial<any>) => Promise<void>;
}

export function UpdateProjectPanel({
  project,
  open,
  onClose,
  onSave,
}: UpdateProjectPanelProps) {
  const [mounted, setMounted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [doiStages, setDoiStages] = useState<ApiDOIStage[]>([]);
  const [togglingWf, setTogglingWf] = useState<string | null>(null);

  const [form, setForm] = useState<EditState>({
    overallStatus: project.overallStatus ?? "",
    plannedStart: project.plannedStart ?? "",
    responsibleHQ: project.responsibleHQ ?? "",
    results: Array.isArray(project.results) ? project.results.join("\n") : "",
    nextSteps: Array.isArray(project.nextSteps)
      ? project.nextSteps.join("\n")
      : "",
    criticalPoints: Array.isArray(project.criticalPoints)
      ? project.criticalPoints.join("\n")
      : "",
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    setForm({
      overallStatus: project.overallStatus ?? "",
      plannedStart: project.plannedStart ?? "",
      responsibleHQ: project.responsibleHQ ?? "",
      results: Array.isArray(project.results) ? project.results.join("\n") : "",
      nextSteps: Array.isArray(project.nextSteps)
        ? project.nextSteps.join("\n")
        : "",
      criticalPoints: Array.isArray(project.criticalPoints)
        ? project.criticalPoints.join("\n")
        : "",
    });
    setSaved(false);
    // Load DOI stages
    doiService
      .getAllStages(project.apiId)
      .then(setDoiStages)
      .catch(console.error);
  }, [open, project.apiId]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const set = <K extends keyof EditState>(key: K, val: EditState[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave?.({
        overallStatus: form.overallStatus,
        plannedStart: form.plannedStart,
        responsibleHQ: form.responsibleHQ,
        results: form.results.split("\n").filter(Boolean),
        nextSteps: form.nextSteps.split("\n").filter(Boolean),
        criticalPoints: form.criticalPoints.split("\n").filter(Boolean),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error("Save failed", e);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleWorkflow = async (
    stageKey: string,
    workflowSeq: number,
    currentValue: boolean
  ) => {
    const key = `${stageKey}-${workflowSeq}`;
    setTogglingWf(key);
    try {
      await doiService.toggleWorkflow(
        project.apiId,
        stageKey,
        workflowSeq,
        !currentValue
      );
      const updated = await doiService.getAllStages(project.apiId);
      setDoiStages(updated);
    } catch (e) {
      console.error("Toggle failed", e);
    } finally {
      setTogglingWf(null);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300",
          open
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        )}
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Update Project"
        className={cn(
          "fixed top-0 right-0 bottom-0 z-50 w-full sm:w-[520px]",
          "flex flex-col bg-card shadow-2xl",
          "transition-transform duration-300 ease-in-out",
          open ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold sm:text-base">
              Update Project
            </h2>
            <p className="text-xs text-muted-foreground">
              {project.id} · {project.serviceArea}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Status */}
          <Section title="Status">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Overall Status">
                <select
                  value={form.overallStatus}
                  onChange={(e) => set("overallStatus", e.target.value)}
                  className={SELECT}
                >
                  {OVERALL_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Planned Start at SSC">
                <input
                  type="date"
                  value={form.plannedStart}
                  onChange={(e) => set("plannedStart", e.target.value)}
                  className={INPUT}
                />
              </Field>
            </div>
          </Section>

          {/* Ownership */}
          <Section title="Ownership">
            <Field label="Responsible HQ">
              <input
                type="text"
                value={form.responsibleHQ}
                onChange={(e) => set("responsibleHQ", e.target.value)}
                className={INPUT}
                placeholder="Name"
              />
            </Field>
          </Section>

          {/* DOI Workflows */}
          <Section title="DOI Workflows">
            <p className="mb-3 text-xs text-muted-foreground">
              Toggle workflow completion for each DOI stage.
            </p>
            <div className="space-y-4">
              {DOI_STAGES.map((stageDef) => {
                const apiStage = doiStages.find(
                  (s) => s.stage_key === stageDef.key
                );
                const workflows = apiStage?.workflows ?? [];
                const done = workflows.filter((w) => w.is_completed).length;
                const total = workflows.length;

                return (
                  <div
                    key={stageDef.key}
                    className="rounded-xl border border-border overflow-hidden"
                  >
                    {/* Stage header */}
                    <div className="flex items-center justify-between bg-surface px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                          DOI {stageDef.stage}
                        </span>
                        <span className="text-[11px] font-semibold text-foreground">
                          {stageDef.title}
                        </span>
                      </div>
                      <span className="text-[10px] font-medium text-muted-foreground">
                        {done}/{total} complete
                      </span>
                    </div>

                    {/* Workflow rows */}
                    {workflows.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-muted-foreground">
                        No workflows loaded.
                      </div>
                    ) : (
                      <div className="divide-y divide-border">
                        {workflows.map((wf) => {
                          const key = `${stageDef.key}-${wf.workflow_seq}`;
                          const isToggling = togglingWf === key;
                          return (
                            <label
                              key={wf.workflow_seq}
                              className={cn(
                                "flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors",
                                wf.is_completed
                                  ? "bg-rag-green/5"
                                  : "hover:bg-muted/30"
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={wf.is_completed}
                                disabled={isToggling}
                                onChange={() =>
                                  handleToggleWorkflow(
                                    stageDef.key,
                                    wf.workflow_seq,
                                    wf.is_completed
                                  )
                                }
                                className="mt-0.5 h-4 w-4 shrink-0 rounded border-border text-brand focus:ring-ring/30"
                              />
                              <span
                                className={cn(
                                  "text-xs leading-relaxed",
                                  wf.is_completed
                                    ? "text-muted-foreground line-through"
                                    : "text-foreground"
                                )}
                              >
                                {wf.workflow_label}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Section>

          {/* Narrative */}
          <Section title="Narrative Update">
            <div className="space-y-3">
              <NarrativeField
                label="Results since last update"
                accent="bg-rag-green"
                value={form.results}
                onChange={(v) => set("results", v)}
                placeholder="One result per line"
              />
              <NarrativeField
                label="Next steps until next update"
                accent="bg-brand"
                value={form.nextSteps}
                onChange={(v) => set("nextSteps", v)}
                placeholder="One action item per line"
              />
              <NarrativeField
                label="Critical open points & decisions"
                accent="bg-rag-red"
                value={form.criticalPoints}
                onChange={(v) => set("criticalPoints", v)}
                placeholder="One critical point per line"
              />
            </div>
          </Section>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-border px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            {saved ? (
              <span className="flex items-center gap-1.5 text-sm text-rag-green font-medium animate-fade-in">
                <CheckCircle2 className="h-4 w-4" /> Saved
              </span>
            ) : (
              <span className="hidden sm:block text-xs text-muted-foreground">
                Changes saved directly to the database.
              </span>
            )}
            <div className="flex gap-2 ml-auto">
              <Button variant="ghost" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </div>
        </div>
      </aside>
    </>,
    document.body
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border pb-1.5">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

function NarrativeField({
  label,
  accent,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  accent: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className={cn("h-0.5 w-full", accent)} />
      <div className="px-3 py-2">
        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
          {label}
        </label>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className={TEXTAREA}
        />
      </div>
    </div>
  );
}
