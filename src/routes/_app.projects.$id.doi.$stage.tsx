//routes/_app.projects.$id.doi.$stage.tsx

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/app-layout/AppLayout";
import { DOIGantt } from "@/components/doi-gantt/DOIGantt";
import { DOIStageModal } from "@/components/doi/DOIStageModal";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import { useAuth, canUpdateTransition } from "@/lib/auth";

export const Route = createFileRoute("/_app/projects/$id/doi/$stage")({
  component: DOIStagePage,
});

function mapProject(t: ApiTransition) {
  return {
    id: String(t.id),
    apiId: t.id,
    currentDOI: t.current_doi ?? 1,
    plannedStart: t.planned_start_date ?? "",
    goLivePlanned: t.go_live_planned_date ?? "",
  };
}

function DOIStagePage() {
  const { id, stage } = Route.useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const editable = canUpdateTransition(user?.role);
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
      // There was no catch here at all: any failure left `project` null and
      // `if (loading || !project)` rendered the spinner forever.
      console.error("Failed to load DOI stage", e);
      setError(e instanceof Error ? e.message : "Failed to load.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const project = useMemo(
    () => (transition ? mapProject(transition) : null),
    [transition],
  );
  const transitionCode = transition?.transition_code || "—";

  const selectedApiStage = useMemo(
    () => doiStages.find((s) => s.stage_key === stage),
    [doiStages, stage],
  );

  const openStage = useCallback(
    (stageKey: string) => {
      navigate({
        to: "/projects/$id/doi/$stage",
        params: { id, stage: stageKey },
      });
    },
    [id, navigate],
  );

  const closeStage = useCallback(() => {
    navigate({ to: "/projects/$id", params: { id } });
  }, [id, navigate]);

  // None of these refetch on their own any more. The matrix issues them in a
  // loop when saving a draft, so a reload per write meant a stale response
  // could land mid-loop and clobber writes still in flight. The matrix calls
  // `onPersisted` once when the whole batch has landed.
  const handleToggleWorkflow = useCallback(
    async (workflowSeq: number, currentValue: boolean) => {
      await doiService.toggleWorkflow(
        Number(id),
        stage,
        workflowSeq,
        !currentValue,
      );
    },
    [id, stage],
  );

  const handleUpdateStageDates = useCallback(
    async (start: string, end: string) => {
      await doiService.updateStage(Number(id), stage, {
        start_date: start || null,
        end_date: end || null,
      });
    },
    [id, stage],
  );

  const handleUpdateWorkflowDates = useCallback(
    async (workflowSeq: number, start: string, end: string) => {
      await doiService.updateWorkflowDates(
        Number(id),
        stage,
        workflowSeq,
        start || null,
        end || null,
      );
    },
    [id, stage],
  );

  const handleSubmitStage = useCallback(async () => {
    await doiService.submitStage(Number(id), stage);
  }, [id, stage]);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="rounded-xl border border-border bg-card p-12 text-center">
        <h2 className="text-lg font-semibold">
          Could not load this transition
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error || "Transition not found."}
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => load()}
            className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted"
          >
            Try again
          </button>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-sm text-brand-deep hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Back to projects
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Gantt chart" subtitle={transitionCode} />

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Link to="/projects" className="hover:text-foreground">
          Projects
        </Link>
        <span>/</span>
        <Link
          to="/projects/$id"
          params={{ id }}
          className="hover:text-foreground"
        >
          {transitionCode}
        </Link>
        <span>/</span>
        <button
          type="button"
          onClick={() => navigate({ to: "/projects/$id", params: { id } })}
          className="inline-flex items-center gap-1 hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to project
        </button>
      </div>

      <DOIGantt
        project={project}
        doiStages={doiStages}
        onStageClick={openStage}
      />

      <DOIStageModal
        open={!!selectedApiStage}
        stageKey={stage}
        apiStage={selectedApiStage}
        editable={editable}
        onClose={closeStage}
        onToggle={handleToggleWorkflow}
        onUpdateStageDates={handleUpdateStageDates}
        onUpdateWorkflowDates={handleUpdateWorkflowDates}
        onSubmitStage={handleSubmitStage}
        onPersisted={load}
      />
    </div>
  );
}
