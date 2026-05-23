import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ArrowLeft, Download, Edit3, Share2, Loader2 } from "lucide-react";
import { Button, Card, CardHeader, StatusDot } from "@/components/ui-kit";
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

function ProjectDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const editable = canEdit(user?.role);
  const [updateOpen, setUpdateOpen] = useState(false);
  const [transition, setTransition] = useState<ApiTransition | null>(null);
  const [doiStages, setDoiStages] = useState<ApiDOIStage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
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
  };

  useEffect(() => {
    load();
  }, [id]);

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

  return (
    <>
      <div className="space-y-6">
        {/* ── Header ── */}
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
            <Button variant="outline" size="sm">
              <Share2 className="h-4 w-4" /> Share
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" /> Export
            </Button>
            {editable && (
              <Button size="sm" onClick={() => setUpdateOpen(true)}>
                <Edit3 className="h-4 w-4" /> Update
              </Button>
            )}
          </div>
        </div>

        {/* ── Info Grid ── */}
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

        {/* ── DOI Panel ── */}
        <DOIPanel project={project} doiStages={doiStages} onRefresh={load} />

        {/* ── Narratives ── */}
        <div className="grid gap-4 lg:grid-cols-3">
          <NarrativeCard
            title="Results since last update"
            items={
              project.results.length
                ? project.results
                : ["No results logged yet."]
            }
            accent="bg-rag-green"
          />
          <NarrativeCard
            title="Next steps until next update"
            items={
              project.nextSteps.length
                ? project.nextSteps
                : ["No next steps logged yet."]
            }
            accent="bg-teal"
          />
          <NarrativeCard
            title="Critical open points & decisions"
            items={
              project.criticalPoints.length
                ? project.criticalPoints
                : ["No critical points."]
            }
            accent="bg-rag-red"
          />
        </div>

        {/* ── Team & Key Dates ── */}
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

      {/* ── Update Drawer ── */}
      {editable && (
        <UpdateProjectPanel
          project={project}
          open={updateOpen}
          onClose={() => setUpdateOpen(false)}
          onSave={async (updated) => {
            await transitionService.update(transition.id, {
              unit: updated.unit,
              vertical: updated.vertical,
              service_area: updated.serviceArea,
              job_position: updated.jobPosition,
              overall_status: updated.overallStatus,
              rag_status: updated.rag,
              planned_start_date: updated.plannedStart,
              cutover_date: updated.cutoverDate,
              hypercare_start_date: updated.hypercareStart,
              hypercare_end_date: updated.hypercareEnd,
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

function NarrativeCard({
  title,
  items,
  accent,
}: {
  title: string;
  items: string[];
  accent: string;
}) {
  return (
    <Card>
      <div className="flex items-center gap-2 border-b border-border px-5 py-4">
        <span className={cn("h-2.5 w-2.5 rounded-full", accent)} />
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      <div className="space-y-3 p-5">
        {items.map((item, i) => (
          <div key={i} className="flex gap-3 text-sm text-foreground/90">
            <StatusDot status="milestone" />
            <p>{item}</p>
          </div>
        ))}
      </div>
    </Card>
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
