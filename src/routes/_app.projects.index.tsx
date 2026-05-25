import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, useEffect, useCallback } from "react";
import { Archive, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/AppLayout";
import { DashboardCellEditor } from "@/components/DashboardCellEditor";
import { ProjectsToolbar } from "@/components/projects/ProjectsToolbar";
import { ProjectsTable } from "@/components/projects/ProjectsTable";
import {
  DOI_COLUMNS,
  type EditableField,
  type EditState,
} from "@/components/projects/projects.constants";
import type { SSCType } from "@/data/mock";
import { useAuth } from "@/lib/auth";
import { DOI_STAGES } from "@/data/doiData";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import { Button } from "@/components/ui-kit";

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

function mapTransition(t: ApiTransition) {
  return {
    id: String(t.id),
    apiId: t.id,
    unit: t.unit ?? "",
    vertical: t.vertical ?? "",
    serviceArea: t.service_area ?? "",
    jobPosition: t.job_position ?? "",
    sscType: (t.ssc_type as SSCType) ?? "TSSC",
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
    workPackages: [],
    results: t.results_text ? t.results_text.split("\n").filter(Boolean) : [],
    nextSteps: t.next_steps_text
      ? t.next_steps_text.split("\n").filter(Boolean)
      : [],
    criticalPoints: t.critical_points_text
      ? t.critical_points_text.split("\n").filter(Boolean)
      : [],
  };
}

function ProjectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate({ from: Route.fullPath });
  const { sscType: routeSSCType, q: routeQ } = Route.useSearch();

  const [transitions, setTransitions] = useState<ApiTransition[]>([]);
  const [loading, setLoading] = useState(true);
  const [doiStagesCache, setDoiStagesCache] = useState<
    Record<number, ApiDOIStage[]>
  >({});
  const [query, setQuery] = useState(routeQ ?? "");
  const [status, setStatus] = useState<string>("ALL");
  const [expandedStage, setExpandedStage] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>(null);
  const [doiRefresh, setDoiRefresh] = useState(0);
  const [archiveTarget, setArchiveTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [archiving, setArchiving] = useState(false);

  const sscType = routeSSCType ?? "ALL";
  const canArchive = user?.role === "TRANSITION_OWNER";

  useEffect(() => {
    if (routeQ && routeQ !== query) setQuery(routeQ);
  }, [routeQ]);

  const loadTransitions = useCallback(async () => {
    setLoading(true);
    try {
      const filters: Record<string, string> = {};
      if (sscType !== "ALL") filters.ssc_type = sscType;
      if (status !== "ALL") filters.status = status;
      if (query.trim()) filters.q = query.trim();
      const data = await transitionService.getAll(filters);
      setTransitions(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [sscType, status, query]);

  useEffect(() => {
    loadTransitions();
  }, [loadTransitions]);

  const loadDoiStages = useCallback(
    async (transitionId: number) => {
      if (doiStagesCache[transitionId]) return;
      try {
        const stages = await doiService.getAllStages(transitionId);
        setDoiStagesCache((prev) => ({ ...prev, [transitionId]: stages }));
      } catch (e) {
        console.error(e);
      }
    },
    [doiStagesCache]
  );

  useEffect(() => {
    if (!expandedStage) return;
    transitions.forEach((t) => loadDoiStages(t.id));
  }, [expandedStage, transitions, loadDoiStages]);

  const projects = useMemo(() => transitions.map(mapTransition), [transitions]);
  const expandedIndex = DOI_COLUMNS.findIndex((s) => s.key === expandedStage);
  const activeStage = expandedStage
    ? (DOI_COLUMNS.find((s) => s.key === expandedStage) ?? null)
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

  const activeStageTitle = expandedStage
    ? (DOI_STAGES.find((s) => s.key === expandedStage)?.title ?? null)
    : null;

  const isWorkPackageChecked = useCallback(
    (projectId: string, stageKey: string, wpId: number): boolean => {
      const stages = doiStagesCache[Number(projectId)];
      if (!stages) return false;
      const stage = stages.find((s) => s.stage_key === stageKey);
      return (
        stage?.workflows.find((w) => w.workflow_seq === wpId)?.is_completed ??
        false
      );
    },
    [doiStagesCache]
  );

  const getWorkflowDates = useCallback(
    (projectId: string, stageKey: string, wpId: number) => {
      const stages = doiStagesCache[Number(projectId)];
      if (!stages) return { startDate: "", endDate: "" };
      const stage = stages.find((s) => s.stage_key === stageKey);
      const wf = stage?.workflows.find((w) => w.workflow_seq === wpId);
      return {
        startDate: wf?.start_date ? wf.start_date.split("T")[0] : "",
        endDate: wf?.end_date ? wf.end_date.split("T")[0] : "",
      };
    },
    [doiStagesCache]
  );

  const handleWorkflowDatesUpdated = useCallback(
    (
      projectId: string,
      stageKey: string,
      wpId: number,
      start: string,
      end: string
    ) => {
      const apiId = Number(projectId);
      setDoiStagesCache((prev) => ({
        ...prev,
        [apiId]: (prev[apiId] ?? []).map((s) =>
          s.stage_key !== stageKey
            ? s
            : {
                ...s,
                workflows: s.workflows.map((w) =>
                  w.workflow_seq !== wpId
                    ? w
                    : { ...w, start_date: start || null, end_date: end || null }
                ),
              }
        ),
      }));
    },
    []
  );

  const toggleWorkPackage = useCallback(
    async (projectId: string, stageKey: string, wpId: number) => {
      const apiId = Number(projectId);
      const stages = doiStagesCache[apiId];
      const stage = stages?.find((s) => s.stage_key === stageKey);
      const wf = stage?.workflows.find((w) => w.workflow_seq === wpId);
      const currentlyChecked = wf?.is_completed ?? false;
      setDoiStagesCache((prev) => ({
        ...prev,
        [apiId]: (prev[apiId] ?? []).map((s) =>
          s.stage_key !== stageKey
            ? s
            : {
                ...s,
                workflows: s.workflows.map((w) =>
                  w.workflow_seq !== wpId
                    ? w
                    : { ...w, is_completed: !currentlyChecked }
                ),
              }
        ),
      }));
      setDoiRefresh((v) => v + 1);
      try {
        await doiService.toggleWorkflow(
          apiId,
          stageKey,
          wpId,
          !currentlyChecked
        );
      } catch {
        setDoiStagesCache((prev) => ({
          ...prev,
          [apiId]: (prev[apiId] ?? []).map((s) =>
            s.stage_key !== stageKey
              ? s
              : {
                  ...s,
                  workflows: s.workflows.map((w) =>
                    w.workflow_seq !== wpId
                      ? w
                      : { ...w, is_completed: currentlyChecked }
                  ),
                }
          ),
        }));
        setDoiRefresh((v) => v + 1);
      }
    },
    [doiStagesCache]
  );

  function openEditor(
    projectId: string,
    field: EditableField,
    label: string,
    value: string | number | undefined,
    inputType: "text" | "date" = "text"
  ) {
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
      await loadTransitions();
    } catch (e) {
      console.error(e);
    }
    setEditState(null);
  }

  function handleArchiveRequest(projectId: string) {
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
      await loadTransitions();
    } catch (e) {
      console.error(e);
    } finally {
      setArchiving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Transition master list across SSC projects"
      />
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
            onArchive={handleArchiveRequest}
            onEdit={openEditor}
            isWorkPackageChecked={isWorkPackageChecked}
            getWorkflowDates={getWorkflowDates}
            onToggleWorkPackage={toggleWorkPackage}
            onWorkflowDatesUpdated={handleWorkflowDatesUpdated}
            rowKeySeed={doiRefresh}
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

      {/* Archive confirmation */}
      {archiveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rag-amber/10">
                  <Archive className="h-5 w-5 text-rag-amber" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    Archive Transition
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Data is preserved — you can export it anytime.
                  </p>
                </div>
              </div>
              <p className="text-sm text-foreground mb-6">
                Are you sure you want to archive{" "}
                <span className="font-semibold">"{archiveTarget.name}"</span>?{" "}
                It will be hidden from the dashboard but all data remains in the
                database.
              </p>
              <div className="flex items-center justify-end gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setArchiveTarget(null)}
                  disabled={archiving}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleArchiveConfirm}
                  disabled={archiving}
                >
                  {archiving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Archiving…
                    </>
                  ) : (
                    <>
                      <Archive className="h-4 w-4" /> Yes, Archive
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
