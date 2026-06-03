// routes/_app.projects.index.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, useEffect, useCallback } from "react";
import { Loader2 } from "lucide-react";
import { DashboardCellEditor } from "@/components/DashboardCellEditor";
import { ProjectsToolbar } from "@/components/projects/ProjectsToolbar";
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

  // Only TRANSITION_OWNER can archive
  const canArchive = user?.role === "TRANSITION_OWNER";
  const canCancel = user?.role === "TRANSITION_OWNER";

  // VIEWER is read-only — no edits at all
  const isViewer = user?.role === "VIEWER";

  // ── Local filter state ───────────────────────────────────────────────────
  const [query, setQuery] = useState(routeQ ?? "");
  const [status, setStatus] = useState<string>("ALL");
  const [expandedStage, setExpandedStage] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>(null);
  const [archiveTarget, setArchiveTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [archiving, setArchiving] = useState(false);

  // Sync query from URL
  useEffect(() => {
    if (routeQ && routeQ !== query) setQuery(routeQ);
  }, [routeQ]);

  // ── Data hooks ───────────────────────────────────────────────────────────
  const { transitions, projects, loading, reload } = useTransitions({
    sscType,
    status,
    query,
  });

  const {
    doiStagesCache,
    doiRefresh,
    loadStages,
    isWorkPackageChecked,
    getWorkflowDates,
    toggleWorkPackage,
    handleWorkflowDatesUpdated,
  } = useDoiStagesCache();

  // Load DOI stages for ALL transitions on mount (needed for tick badges on DOI columns)
  useEffect(() => {
    transitions.forEach((t) => loadStages(t.id));
  }, [transitions, loadStages]);

  // Also re-load when a stage is expanded (ensures fresh data)
  useEffect(() => {
    if (!expandedStage) return;
    transitions.forEach((t) => loadStages(t.id));
  }, [expandedStage]);

  // ── Derived values ───────────────────────────────────────────────────────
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

  // ── Cell editor — disabled for VIEWERs ──────────────────────────────────
  function openEditor(
    projectId: string,
    field: EditableField,
    label: string,
    value: string | number | undefined,
    inputType: "text" | "date" = "text"
  ) {
    // VIEWER role cannot edit anything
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

  // ── Archive — only TRANSITION_OWNER ─────────────────────────────────────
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

  // ── Cancel — moves to Cancelled status, disappears from dashboard ────────
  async function handleCancel(projectId: string) {
    if (!canCancel) return;
    try {
      await transitionService.changeStatus(Number(projectId), "Cancelled");
      await reload();
    } catch (e) {
      console.error("Failed to cancel transition", e);
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────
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

      <ArchiveConfirmDialog
        target={archiveTarget}
        archiving={archiving}
        onConfirm={handleArchiveConfirm}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
