// routes/_app.projects.index.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, useEffect, useCallback } from "react";
import { Loader2 } from "lucide-react";
import { DashboardCellEditor } from "@/components/DashboardCellEditor";
import {
  ProjectsToolbar,
  type SortOption,
} from "@/components/projects/ProjectsToolbar";
import { ProjectsTable } from "@/components/projects/ProjectsTable";
import { ArchiveConfirmDialog } from "@/components/projects/ArchiveConfirmDialog";
import { useTransitions } from "@/hooks/useTransitions";
import { useDoiStagesCache } from "@/hooks/useDoiStagesCache";
import {
  DOI_COLUMNS,
  type EditableField,
  type EditState,
} from "@/components/projects/projects.constants";
import { DOI_STAGES } from "@/data/doiData";
import type { SSCType } from "@/data/mock";
import { useAuth } from "@/lib/auth";
import { transitionService } from "@/services/transitionService";

type RagValue = "green" | "amber" | "red" | null;

export const Route = createFileRoute("/_app/projects/")({
  validateSearch: (search: Record<string, unknown>) => ({
    sscType:
      search.sscType === "TSSC" ||
      search.sscType === "CSSC" ||
      search.sscType === "ITSSC"
        ? (search.sscType as SSCType)
        : "ALL",
    q: typeof search.q === "string" ? search.q : "",
  }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate({ from: Route.fullPath });
  const { sscType: routeSSCType, q: routeQ } = Route.useSearch();
  const sscType = routeSSCType ?? "ALL";

  const canArchive = user?.role === "TRANSITION_OWNER";
  const canCancel =
    user?.role === "TRANSITION_OWNER" || user?.role === "SSC_HEAD";
  const isViewer = user?.role === "VIEWER";

  // Scoped SSC leads — backend already filters by scope, just lock the UI label
  const lockedSSC =
    user?.role === "TSSC_LEAD"
      ? "TSSC"
      : user?.role === "CSSC_LEAD"
        ? "CSSC"
        : user?.role === "ITSSC_LEAD"
          ? "ITSSC"
          : null;

  const [query, setQuery] = useState(routeQ ?? "");
  const [status, setStatus] = useState<string>("ALL");
  const [sort, setSort] = useState<SortOption>("newest_first");
  const [expandedStage, setExpandedStage] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>(null);
  const [archiveTarget, setArchiveTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [transitionRagMap, setTransitionRagMap] = useState<
    Record<string, RagValue>
  >({});

  useEffect(() => {
    if (routeQ && routeQ !== query) setQuery(routeQ);
  }, [routeQ]);

  // For scoped users (TSSC/CSSC/ITSSC leads), backend already filters by scope.
  // Pass "ALL" so we don't double-filter and block all results.
  const effectiveSscType = lockedSSC ? "ALL" : sscType;

  const { transitions, projects, loading, reload } = useTransitions({
    sscType: effectiveSscType,
    status,
    query,
    sort,
  });

  const {
    doiStagesCache,
    doiRefresh,
    loadStages,
    isWorkPackageChecked,
    getWorkflowDates,
    getWorkflowTickColor,
    getDoiBadgeColor,
    toggleWorkPackage,
    handleWorkflowDatesUpdated,
    setWorkflowTickColor,
    setDoiBadgeColor,
  } = useDoiStagesCache();

  useEffect(() => {
    const map: Record<string, RagValue> = {};
    transitions.forEach((t) => {
      map[String(t.id)] = (t.gantt_rag_status as RagValue) ?? null;
    });
    setTransitionRagMap(map);
  }, [transitions]);

  useEffect(() => {
    transitions.forEach((t) => loadStages(t.id));
  }, [transitions, loadStages]);
  useEffect(() => {
    if (!expandedStage) return;
    transitions.forEach((t) => loadStages(t.id));
  }, [expandedStage]);

  const expandedIndex = DOI_COLUMNS.findIndex((s) => s.key === expandedStage);
  const activeStage = expandedStage
    ? (DOI_COLUMNS.find((s) => s.key === expandedStage) ?? null)
    : null;
  const activeStageTitle = expandedStage
    ? (DOI_STAGES.find((s) => s.key === expandedStage)?.title ?? null)
    : null;

  const activeStageData = useMemo(() => {
    if (!expandedStage) return null;
    const firstStages = Object.values(doiStagesCache)[0];
    if (!firstStages) return null;
    const stage = firstStages.find((s) => s.stage_key === expandedStage);
    if (!stage) return null;
    return {
      workPackages: stage.workflows.map((wf) => ({
        id: wf.workflow_seq,
        label: wf.workflow_label,
        description: "",
      })),
    };
  }, [expandedStage, doiStagesCache, doiRefresh]);

  const getTransitionRagStatus = useCallback(
    (projectId: string): RagValue => transitionRagMap[projectId] ?? null,
    [transitionRagMap]
  );

  const handleSetTransitionRag = useCallback(
    async (projectId: string, color: RagValue, newStatus: string | null) => {
      setTransitionRagMap((prev) => ({ ...prev, [projectId]: color }));
      try {
        await transitionService.setGanttRag(Number(projectId), color);
        if (newStatus) {
          await transitionService.changeStatus(Number(projectId), newStatus);
          await reload();
        }
      } catch (e) {
        console.error("Failed to set RAG/status", e);
      }
    },
    [reload]
  );

  const handleCancel = useCallback(
    async (projectId: string) => {
      try {
        await transitionService.changeStatus(Number(projectId), "Cancelled");
        await transitionService.setGanttRag(Number(projectId), "red");
        setTransitionRagMap((prev) => ({ ...prev, [projectId]: "red" }));
        await reload();
      } catch (e) {
        console.error("Failed to cancel", e);
      }
    },
    [reload]
  );

  function openEditor(
    projectId: string,
    field: EditableField,
    label: string,
    value: string | number | undefined,
    inputType: "text" | "date" = "text"
  ) {
    if (isViewer) return;
    setEditState({
      projectId,
      field,
      label,
      value: value == null ? "" : String(value),
      inputType,
    });
  }

  async function handleSaveEdit(value: string) {
    if (!editState) return;
    const fieldMap: Record<EditableField, string> = {
      unit: "unit",
      vertical: "vertical",
      serviceArea: "service_area",
      jobPosition: "job_position",
      responsibleSSC: "responsible_hq_name",
      responsibleHQ: "responsible_hq_name",
      requiredFTE: "required_fte",
      capacityType: "capacity_type",
      plannedStart: "planned_start_date",
      hypercareEnd: "planned_end_date",
    };
    const backendField = fieldMap[editState.field];
    if (!backendField) {
      setEditState(null);
      return;
    }
    try {
      await transitionService.update(Number(editState.projectId), {
        [backendField]:
          editState.field === "requiredFTE" ? Number(value || 0) : value,
      });
      await reload();
    } catch (e) {
      console.error(e);
    }
    setEditState(null);
  }

  function handleArchiveRequest(projectId: string) {
    if (!canArchive) return;
    const t = transitions.find((tr) => String(tr.id) === projectId);
    setArchiveTarget({
      id: projectId,
      name: t?.service_area || t?.service_title || `Transition #${projectId}`,
    });
  }

  async function handleArchiveConfirm() {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await transitionService.archive(Number(archiveTarget.id));
      setArchiveTarget(null);
      await reload();
    } catch (e) {
      console.error(e);
    } finally {
      setArchiving(false);
    }
  }

  return (
    <div>
      <div className="overflow-hidden rounded-[24px] border border-border bg-card shadow-card">
        <ProjectsToolbar
          query={query}
          onQueryChange={setQuery}
          sscType={sscType}
          onSSCTypeChange={(value) =>
            navigate({ search: (prev) => ({ ...prev, sscType: value }) })
          }
          status={status}
          onStatusChange={setStatus}
          sort={sort}
          onSortChange={setSort}
          lockedSSC={lockedSSC}
          projects={projects}
          doiStagesCache={doiStagesCache}
        />
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <p className="text-sm font-medium">No transitions found.</p>
            <p className="mt-1 text-xs">Try a different search or filter.</p>
          </div>
        ) : (
          <ProjectsTable
            projects={projects}
            expandedStage={expandedStage}
            expandedIndex={expandedIndex}
            activeStage={activeStage}
            activeStageData={activeStageData}
            activeStageTitle={activeStageTitle}
            setExpandedStage={setExpandedStage}
            canArchive={canArchive}
            canCancel={canCancel}
            isViewer={isViewer}
            onArchive={handleArchiveRequest}
            onCancel={handleCancel}
            onEdit={openEditor}
            isWorkPackageChecked={isWorkPackageChecked}
            getWorkflowDates={getWorkflowDates}
            getWorkflowTickColor={getWorkflowTickColor}
            getDoiBadgeColor={getDoiBadgeColor}
            getTransitionRagStatus={getTransitionRagStatus}
            onToggleWorkPackage={toggleWorkPackage}
            onWorkflowDatesUpdated={handleWorkflowDatesUpdated}
            onSetWorkflowTickColor={setWorkflowTickColor}
            onSetDoiBadgeColor={setDoiBadgeColor}
            onSetTransitionRag={handleSetTransitionRag}
            rowKeySeed={doiRefresh}
            doiStagesCache={doiStagesCache}
          />
        )}
      </div>
      <DashboardCellEditor
        open={!!editState}
        title="Update field"
        label={editState?.label ?? ""}
        field={editState?.field ?? ""}
        initialValue={editState?.value ?? ""}
        inputType={editState?.inputType ?? "text"}
        onClose={() => setEditState(null)}
        onSave={handleSaveEdit}
      />
      <ArchiveConfirmDialog
        target={archiveTarget}
        archiving={archiving}
        onConfirm={handleArchiveConfirm}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
