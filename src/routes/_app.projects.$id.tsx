// routes/_app.projects.$id.tsx
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { DOIPanel } from "@/components/DOIPanel";
import { ExportButton } from "@/components/ExportButton";
import { LogCard } from "@/components/project-detail/LogCard";
import { ProjectInfoGrid } from "@/components/project-detail/ProjectInfoGrid";
import { TeamAndDates } from "@/components/project-detail/TeamAndDates";
import {
  mapToProject,
  parseLogs,
  serializeLogs,
} from "@/components/project-detail/utils";
import type { LogEntry } from "@/components/project-detail/types";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import { canUpdateTransition, useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_app/projects/$id")({
  component: ProjectDetail,
});

function ProjectDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const canUpdate = canUpdateTransition(user?.role);

  // Key Dates box: Transition Manager and SSC India Head only.
  // (Log cards use `canUpdate` — every role except the Stakeholder viewer.)
  const isTransitionOwner =
    user?.role === "TRANSITION_OWNER" || user?.role === "SSC_HEAD";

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
  const authorName = user?.name ?? "Unknown";

  const saveLogs = async (
    field: "results_text" | "next_steps_text" | "critical_points_text",
    logs: LogEntry[],
  ) => {
    const serialized = serializeLogs(logs);
    await transitionService.update(transition.id, { [field]: serialized });
    setTransition((prev) => (prev ? { ...prev, [field]: serialized } : prev));
  };

  return (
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
        <ExportButton singleTransition={transition} variant="project" />
      </div>

      {/* Info grid */}
      <ProjectInfoGrid
        transition={transition}
        project={project}
        canUpdate={canUpdate}
      />

      {/* Gantt / DOI panel */}
      <DOIPanel project={project} doiStages={doiStages} onRefresh={load} />

      {/* Log cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        <LogCard
          title="Results since last update"
          accentDot="bg-rag-green"
          logs={parseLogs(transition.results_text)}
          canAddEdit={canUpdate}
          authorName={authorName}
          onSave={(logs) => saveLogs("results_text", logs)}
        />
        <LogCard
          title="Next steps until next update"
          accentDot="bg-teal"
          logs={parseLogs(transition.next_steps_text)}
          canAddEdit={canUpdate}
          authorName={authorName}
          onSave={(logs) => saveLogs("next_steps_text", logs)}
        />
        <LogCard
          title="Critical open points & decisions"
          accentDot="bg-rag-red"
          logs={parseLogs(transition.critical_points_text)}
          canAddEdit={canUpdate}
          authorName={authorName}
          onSave={(logs) => saveLogs("critical_points_text", logs)}
        />
      </div>

      {/* Team — visible to all roles */}
      {/* Key Dates — TRANSITION_OWNER only */}
      <TeamAndDates
        responsibleSSC={project.responsibleSSC}
        responsibleHQ={project.responsibleHQ}
        plannedStart={project.plannedStart}
        plannedEnd={project.plannedEnd}
        showKeyDates={isTransitionOwner}
      />
    </div>
  );
}
