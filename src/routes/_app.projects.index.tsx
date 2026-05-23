import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, useEffect, useCallback } from "react";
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
import { useAuth, visibleSSCFilter } from "@/lib/auth";
import { DOI_STAGES } from "@/data/doiData";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_app/projects/")({
  validateSearch: (search: Record<string, unknown>) => ({
    sscType:
      search.sscType === "TSSC" ||
      search.sscType === "CSSC" ||
      search.sscType === "ITSSC"
        ? (search.sscType as SSCType)
        : "ALL",
  }),
  component: ProjectsPage,
});

// Map ApiTransition to the shape ProjectsTable/ProjectRow expects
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
    cutoverDate: t.cutover_date ?? "",
    hypercareStart: t.hypercare_start_date ?? "",
    hypercareEnd: t.hypercare_end_date ?? "",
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
  const { sscType: routeSSCType } = Route.useSearch();
  const visibleFilter = visibleSSCFilter(user?.role);

  const [transitions, setTransitions] = useState<ApiTransition[]>([]);
  const [loading, setLoading] = useState(true);
  const [doiStagesCache, setDoiStagesCache] = useState<
    Record<number, ApiDOIStage[]>
  >({});
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>("ALL");
  const [expandedStage, setExpandedStage] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>(null);
  const [doiRefresh, setDoiRefresh] = useState(0);

  const sscType = routeSSCType ?? "ALL";

  // Load transitions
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
      console.error("Failed to load transitions", e);
    } finally {
      setLoading(false);
    }
  }, [sscType, status, query]);

  useEffect(() => {
    loadTransitions();
  }, [loadTransitions]);

  // Load DOI stages for a transition when expanded
  const loadDoiStages = useCallback(
    async (transitionId: number) => {
      if (doiStagesCache[transitionId]) return;
      try {
        const stages = await doiService.getAllStages(transitionId);
        setDoiStagesCache((prev) => ({ ...prev, [transitionId]: stages }));
      } catch (e) {
        console.error("Failed to load DOI stages", e);
      }
    },
    [doiStagesCache]
  );

  // When a stage column is expanded, load DOI data for all visible transitions
  useEffect(() => {
    if (!expandedStage) return;
    transitions.forEach((t) => loadDoiStages(t.id));
  }, [expandedStage, transitions, loadDoiStages]);

  const projects = useMemo(() => transitions.map(mapTransition), [transitions]);

  const expandedIndex = DOI_COLUMNS.findIndex((s) => s.key === expandedStage);
  const activeStage = expandedStage
    ? (DOI_COLUMNS.find((s) => s.key === expandedStage) ?? null)
    : null;

  // Build activeStageData from DOI stages cache — use first transition's stage as template
  // since workflow labels are the same across all transitions
  const activeStageData = useMemo(() => {
    if (!expandedStage) return null;
    const firstTransitionWithStages = Object.values(doiStagesCache)[0];
    if (!firstTransitionWithStages) return null;
    const stage = firstTransitionWithStages.find(
      (s) => s.stage_key === expandedStage
    );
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

  // Check if a workflow is completed for a given project+stage
  const isWorkPackageChecked = useCallback(
    (projectId: string, stageKey: string, wpId: number): boolean => {
      const apiId = Number(projectId);
      const stages = doiStagesCache[apiId];
      if (!stages) return false;
      const stage = stages.find((s) => s.stage_key === stageKey);
      if (!stage) return false;
      const wf = stage.workflows.find((w) => w.workflow_seq === wpId);
      return wf?.is_completed ?? false;
    },
    [doiStagesCache]
  );

  // Toggle workflow via API
  const toggleWorkPackage = useCallback(
    async (projectId: string, stageKey: string, wpId: number) => {
      const apiId = Number(projectId);
      const stages = doiStagesCache[apiId];
      const stage = stages?.find((s) => s.stage_key === stageKey);
      const wf = stage?.workflows.find((w) => w.workflow_seq === wpId);
      const currentlyChecked = wf?.is_completed ?? false;

      // Optimistic update
      setDoiStagesCache((prev) => {
        const prevStages = prev[apiId] ?? [];
        return {
          ...prev,
          [apiId]: prevStages.map((s) =>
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
        };
      });
      setDoiRefresh((v) => v + 1);

      try {
        await doiService.toggleWorkflow(
          apiId,
          stageKey,
          wpId,
          !currentlyChecked
        );
      } catch (e) {
        console.error("Toggle failed", e);
        // Revert on error
        setDoiStagesCache((prev) => {
          const prevStages = prev[apiId] ?? [];
          return {
            ...prev,
            [apiId]: prevStages.map((s) =>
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
          };
        });
        setDoiRefresh((v) => v + 1);
      }
    },
    [doiStagesCache]
  );

  // Open cell editor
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

  // Save inline cell edit via API
  async function handleSaveEdit(value: string) {
    if (!editState) return;

    const apiId = Number(editState.projectId);

    // Map frontend field names to backend field names
    const fieldMap: Record<EditableField, string> = {
      unit: "unit",
      vertical: "vertical",
      serviceArea: "service_area",
      jobPosition: "job_position",
      responsibleSSC: "responsible_hq_name", // mapped to HQ name for now
      responsibleHQ: "responsible_hq_name",
      requiredFTE: "required_fte",
      capacityType: "capacity_type",
      plannedStart: "planned_start_date",
      hypercareEnd: "hypercare_end_date",
    };

    const backendField = fieldMap[editState.field];
    if (!backendField) {
      setEditState(null);
      return;
    }

    try {
      await transitionService.update(apiId, {
        [backendField]:
          editState.field === "requiredFTE" ? Number(value || 0) : value,
      });
      // Refresh transitions
      await loadTransitions();
    } catch (e) {
      console.error("Update failed", e);
    }
    setEditState(null);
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
            <p className="text-sm">No transitions found.</p>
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
            onEdit={openEditor}
            isWorkPackageChecked={isWorkPackageChecked}
            onToggleWorkPackage={toggleWorkPackage}
            rowKeySeed={doiRefresh}
          />
        )}
      </div>

      <DashboardCellEditor
        open={!!editState}
        title="Update field"
        label={editState?.label ?? ""}
        initialValue={editState?.value ?? ""}
        inputType={editState?.inputType ?? "text"}
        onClose={() => setEditState(null)}
        onSave={handleSaveEdit}
      />
    </div>
  );
}
