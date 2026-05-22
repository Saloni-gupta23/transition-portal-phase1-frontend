import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ClipboardList,
  FileText,
  Lock,
  Target,
} from "lucide-react";
import { PROJECTS } from "@/data/mock";
import {
  DOI_STAGES,
  getStageByKey,
  STAGE_GRADIENT,
  STAGE_SOFT_COLORS,
} from "@/data/doiData";
import {
  getStagePageData,
  loadStageData,
  saveStageData,
} from "@/data/doiStageData";
import { PageHeader } from "@/components/AppLayout";
import { useAuth, canEdit } from "@/lib/auth";
import { Card } from "@/components/ui-kit";
import { DOIStageToast } from "@/components/doi/DOIStageToast";
import { DOIStageTimeline } from "@/components/doi/DOIStageTimeline";
import { DOIStageHeader } from "@/components/doi/DOIStageHeader";
import { DOIStageChecklist } from "@/components/doi/DOIStageChecklist";
import { DOIStageQuickNav } from "@/components/doi/DOIStageQuickNav";
import { DOIStageActionBar } from "@/components/doi/DOIStageActionBar";
import { DOINarrativeField } from "@/components/doi/DOINarrativeField";
import {
  buildDOIStageFormData,
  getCompletionPct,
  getSeededNarratives,
} from "@/lib/doiStagePage";

export const Route = createFileRoute("/_app/projects/$id/doi/$stage")({
  component: DOIStagePage,
});

function DOIStagePage() {
  const { id, stage: stageKey } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const editable = canEdit(user?.role);

  const project = PROJECTS.find((p) => p.id === id);
  const stageDef = getStageByKey(stageKey);
  const stagePageData = getStagePageData(stageKey);

  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [endDate, setEndDate] = useState("");
  const [results, setResults] = useState("");
  const [nextSteps, setNextSteps] = useState("");
  const [criticalPoints, setCriticalPoints] = useState("");
  const [saved, setSaved] = useState(false);
  const [saveAnim, setSaveAnim] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [toastVisible, setToastVisible] = useState(false);

  useEffect(() => {
    if (!project || !stagePageData) return;

    const stored = loadStageData(id, stageKey);

    if (stored) {
      if (stored.checked) setChecked(stored.checked);
      if (stored.startDate) setStartDate(stored.startDate);
      if (stored.endDate) setEndDate(stored.endDate);
      if (stored.results !== undefined) setResults(stored.results);
      if (stored.nextSteps !== undefined) setNextSteps(stored.nextSteps);
      if (stored.criticalPoints !== undefined) {
        setCriticalPoints(stored.criticalPoints);
      }
    } else {
      const seeded = getSeededNarratives(project);
      setResults(seeded.results);
      setNextSteps(seeded.nextSteps);
      setCriticalPoints(seeded.criticalPoints);
    }
  }, [id, stageKey, project, stagePageData]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastVisible(true);
  }, []);

  if (!project || !stageDef || !stagePageData) {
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

  const workPackages = stagePageData.workPackages;
  const totalItems = workPackages.length;
  const { checkedCount, completionPct } = getCompletionPct(checked, totalItems);

  const accentGradient = STAGE_GRADIENT[stageDef.accent];
  const softColor = STAGE_SOFT_COLORS[stageDef.accent];

  function handleToggle(wpId: number) {
    if (!editable) return;
    setChecked((prev) => ({ ...prev, [wpId]: !prev[wpId] }));
    setSaved(false);
  }

  function handleSave() {
    saveStageData(
      id,
      stageKey,
      buildDOIStageFormData({
        checked,
        startDate,
        endDate,
        results,
        nextSteps,
        criticalPoints,
      })
    );

    setSaved(true);
    setSaveAnim(true);
    showToast("Draft saved successfully");
    setTimeout(() => setSaveAnim(false), 1500);
  }

  function handleSubmit() {
    saveStageData(
      id,
      stageKey,
      buildDOIStageFormData({
        checked,
        startDate,
        endDate,
        results,
        nextSteps,
        criticalPoints,
      })
    );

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
  }

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title={`DOI · ${stageDef.title}`}
        subtitle={project.serviceArea}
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
          {project.serviceArea}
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

      <DOIStageChecklist
        workPackages={workPackages}
        checked={checked}
        editable={editable}
        completionPct={completionPct}
        checkedCount={checkedCount}
        totalItems={totalItems}
        softColor={softColor}
        accentGradient={accentGradient}
        onToggle={handleToggle}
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
            icon={<Target className="h-4 w-4" />}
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
