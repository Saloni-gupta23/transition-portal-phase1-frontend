import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ClipboardList,
  FileText,
  Lock,
  Loader2,
} from "lucide-react";
import {
  DOI_STAGES,
  getStageByKey,
  STAGE_GRADIENT,
  STAGE_SOFT_COLORS,
} from "@/data/doiData";
import { PageHeader } from "@/components/AppLayout";
import { useAuth, canEdit } from "@/lib/auth";
import { DOIStageToast } from "@/components/doi/DOIStageToast";
import { DOIStageTimeline } from "@/components/doi/DOIStageTimeline";
import { DOIStageHeader } from "@/components/doi/DOIStageHeader";
import { DOIStageChecklist } from "@/components/doi/DOIStageChecklist";
import { DOIStageQuickNav } from "@/components/doi/DOIStageQuickNav";
import { DOIStageActionBar } from "@/components/doi/DOIStageActionBar";
import { DOINarrativeField } from "@/components/doi/DOINarrativeField";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import { getStagePageData } from "@/data/doiStageData";

export const Route = createFileRoute("/_app/projects/$id/doi/$stage")({
  component: DOIStagePage,
});

function DOIStagePage() {
  const { id, stage: stageKey } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const editable = canEdit(user?.role);

  const stageDef = getStageByKey(stageKey);
  const stagePageData = getStagePageData(stageKey);

  const [apiStage, setApiStage] = useState<ApiDOIStage | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [results, setResults] = useState("");
  const [nextSteps, setNextSteps] = useState("");
  const [criticalPoints, setCriticalPoints] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const [saveAnim, setSaveAnim] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const stage = await doiService.getStage(id, stageKey);
      setApiStage(stage);
      setStartDate(stage.start_date ?? "");
      setEndDate(stage.end_date ?? "");
      setResults(stage.results_text ?? "");
      setNextSteps(stage.next_steps_text ?? "");
      setCriticalPoints(stage.critical_points_text ?? "");
    } catch (e) {
      console.error("Failed to load stage", e);
    } finally {
      setLoading(false);
    }
  }, [id, stageKey]);

  useEffect(() => {
    load();
  }, [load]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastVisible(true);
  }, []);

  if (!stageDef || !stagePageData) {
    return (
      <div className="rounded-xl border border-border bg-card p-12 text-center">
        <h2 className="text-lg font-semibold">Stage not found</h2>
        <Link
          to="/projects/$id"
          params={{ id }}
          className="mt-3 inline-flex items-center gap-1 text-sm text-brand-deep hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to project
        </Link>
      </div>
    );
  }

  if (loading)
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );

  const workflows = apiStage?.workflows ?? [];
  const totalItems = workflows.length;
  const checkedCount = workflows.filter((w) => w.is_completed).length;
  const completionPct =
    totalItems > 0 ? Math.round((checkedCount / totalItems) * 100) : 0;
  const accentGradient = STAGE_GRADIENT[stageDef.accent];
  const softColor = STAGE_SOFT_COLORS[stageDef.accent];

  const workPackages = workflows.map((wf) => ({
    id: wf.workflow_seq,
    label: wf.workflow_label,
    description:
      stagePageData.workPackages.find((wp) => wp.id === wf.workflow_seq)
        ?.description ?? "",
  }));

  const checked: Record<number, boolean> = {};
  workflows.forEach((wf) => {
    checked[wf.workflow_seq] = wf.is_completed;
  });

  async function handleToggle(wpId: number) {
    if (!editable || !apiStage) return;
    const current = checked[wpId] ?? false;
    try {
      await doiService.toggleWorkflow(Number(id), stageKey, wpId, !current);
      await load();
      setSaved(false);
    } catch (e) {
      console.error("Toggle failed", e);
    }
  }

  async function handleUpdateWorkflowDates(
    workflowSeq: number,
    startDate: string,
    endDate: string
  ) {
    await doiService.updateWorkflowDates(
      Number(id),
      stageKey,
      workflowSeq,
      startDate || null,
      endDate || null
    );
    // Optimistically update local state
    setApiStage((prev) =>
      prev
        ? {
            ...prev,
            workflows: prev.workflows.map((wf) =>
              wf.workflow_seq === workflowSeq
                ? {
                    ...wf,
                    start_date: startDate || null,
                    end_date: endDate || null,
                  }
                : wf
            ),
          }
        : prev
    );
  }

  async function handleSave() {
    try {
      await doiService.updateStage(Number(id), stageKey, {
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        results_text: results || undefined,
        next_steps_text: nextSteps || undefined,
        critical_points_text: criticalPoints || undefined,
      });
      setSaved(true);
      setSaveAnim(true);
      showToast("Draft saved successfully");
      setTimeout(() => setSaveAnim(false), 1500);
    } catch (e) {
      console.error("Save failed", e);
    }
  }

  async function handleSubmit() {
    await handleSave();
    try {
      await doiService.submitStage(Number(id), stageKey);
      showToast(`${stageDef.title} submitted!`);
      setTimeout(() => {
        if (stagePageData.nextRoute) {
          navigate({
            to: "/projects/$id/doi/$stage",
            params: { id, stage: stagePageData.nextRoute },
          });
        } else {
          navigate({ to: "/projects/$id", params: { id } });
        }
      }, 1200);
    } catch (e) {
      console.error("Submit failed", e);
    }
  }

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title={`DOI · ${stageDef.title}`}
        subtitle={`Transition #${id}`}
      />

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
        <span className="font-medium text-foreground">
          DOI · {stageDef.title}
        </span>
      </div>

      <DOIStageTimeline
        id={id}
        stageKey={stageKey}
        currentStageNumber={stageDef.stage}
        accentGradient={accentGradient}
      />

      <DOIStageHeader
        stageKey={stageKey}
        stageNumber={stageDef.stage}
        pageTitle={stagePageData.pageTitle}
        pageSubtitle={stagePageData.pageSubtitle}
        accent={stageDef.accent}
        accentGradient={accentGradient}
        completionPct={completionPct}
        checkedCount={checkedCount}
        totalItems={totalItems}
        startDate={startDate}
        endDate={endDate}
        editable={editable}
        onStartDateChange={(value) => {
          setStartDate(value);
          if (endDate && value > endDate) setEndDate("");
          setSaved(false);
        }}
        onEndDateChange={(value) => {
          setEndDate(value);
          setSaved(false);
        }}
      />

      {/* Checklist with per-workflow dates */}
      <DOIStageChecklist
        workPackages={workPackages}
        workflows={workflows}
        editable={editable}
        completionPct={completionPct}
        checkedCount={checkedCount}
        totalItems={totalItems}
        softColor={softColor}
        accentGradient={accentGradient}
        onToggle={handleToggle}
        onUpdateDates={handleUpdateWorkflowDates}
      />

      <div>
        <div className="mb-3 flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Stage Narrative</span>
          {!editable && (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
              <Lock className="h-2.5 w-2.5" /> View only
            </span>
          )}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <DOINarrativeField
            icon={<FileText className="h-4 w-4" />}
            title="Results since last update"
            accent="success"
            value={results}
            onChange={(v) => {
              setResults(v);
              setSaved(false);
            }}
            disabled={!editable}
            placeholder="One result per line..."
          />
          <DOINarrativeField
            icon={<ClipboardList className="h-4 w-4" />}
            title="Next steps until next update"
            accent="brand"
            value={nextSteps}
            onChange={(v) => {
              setNextSteps(v);
              setSaved(false);
            }}
            disabled={!editable}
            placeholder="One action item per line..."
          />
          <DOINarrativeField
            icon={<AlertTriangle className="h-4 w-4" />}
            title="Critical open points & decisions"
            accent="danger"
            value={criticalPoints}
            onChange={(v) => {
              setCriticalPoints(v);
              setSaved(false);
            }}
            disabled={!editable}
            placeholder="One critical point per line..."
          />
        </div>
      </div>

      <DOIStageQuickNav
        id={id}
        stageKey={stageKey}
        currentStageNumber={stageDef.stage}
      />

      <DOIStageActionBar
        id={id}
        prevRoute={stagePageData.prevRoute}
        nextRoute={stagePageData.nextRoute}
        editable={editable}
        saved={saved}
        saveAnim={saveAnim}
        onSave={handleSave}
        onSubmit={handleSubmit}
      />

      <DOIStageToast
        message={toastMsg}
        visible={toastVisible}
        onHide={() => setToastVisible(false)}
      />
    </div>
  );
}
