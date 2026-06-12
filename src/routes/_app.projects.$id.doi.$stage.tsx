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
import { useAuth, canEdit } from "@/lib/auth";

export const Route = createFileRoute("/_app/projects/$id/doi/$stage")({
  component: DOIStagePage,
});

function mapProject(t: ApiTransition) {
  return {
    id: String(t.id),
    apiId: t.id,
    currentDOI: t.current_doi ?? 1,
    plannedStart: t.planned_start_date ?? "",
    plannedEnd: t.planned_end_date ?? "",
  };
}

function DOIStagePage() {
  const { id, stage } = Route.useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const editable = canEdit(user?.role);
  const [transition, setTransition] = useState<ApiTransition | null>(null);
  const [doiStages, setDoiStages] = useState<ApiDOIStage[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, stages] = await Promise.all([
        transitionService.getOne(id),
        doiService.getAllStages(id),
      ]);
      setTransition(t);
      setDoiStages(stages);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const project = useMemo(
    () => (transition ? mapProject(transition) : null),
    [transition]
  );

  const selectedApiStage = useMemo(
    () => doiStages.find((s) => s.stage_key === stage),
    [doiStages, stage]
  );

  const openStage = useCallback(
    (stageKey: string) => {
      navigate({
        to: "/projects/$id/doi/$stage",
        params: { id, stage: stageKey },
      });
    },
    [id, navigate]
  );

  const closeStage = useCallback(() => {
    navigate({ to: "/projects/$id", params: { id } });
  }, [id, navigate]);

  const handleToggleWorkflow = useCallback(
    async (workflowSeq: number, currentValue: boolean) => {
      const newValue = !currentValue;
      await doiService.toggleWorkflow(Number(id), stage, workflowSeq, newValue);
      await load();
    },
    [id, load, stage]
  );

  const handleUpdateStageDates = useCallback(
    async (start: string, end: string) => {
      await doiService.updateStage(Number(id), stage, {
        start_date: start || undefined,
        end_date: end || undefined,
      });
      await load();
    },
    [id, load, stage]
  );

  const handleUpdateWorkflowDates = useCallback(
    async (workflowSeq: number, start: string, end: string) => {
      await doiService.updateWorkflowDates(
        Number(id),
        stage,
        workflowSeq,
        start || null,
        end || null
      );
      await load();
    },
    [id, load, stage]
  );

  if (loading || !project) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Gantt chart" subtitle={`Transition #${id}`} />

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
          Transition #{id}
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
        project={project as any}
        stageKey={stage}
        apiStage={selectedApiStage}
        editable={editable}
        onClose={closeStage}
        onToggle={handleToggleWorkflow}
        onUpdateStageDates={handleUpdateStageDates}
        onUpdateWorkflowDates={handleUpdateWorkflowDates}
      />
    </div>
  );
}
