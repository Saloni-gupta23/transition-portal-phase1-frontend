import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/AppLayout";
import { DashboardCellEditor } from "@/components/DashboardCellEditor";
import { ProjectsToolbar } from "@/components/projects/ProjectsToolbar";
import { ProjectsTable } from "@/components/projects/ProjectsTable";
import {
  DOI_COLUMNS,
  type EditableField,
  type EditState,
} from "@/components/projects/projects.constants";
import { PROJECTS, type Project, type SSCType } from "@/data/mock";
import { useAuth, visibleSSCFilter } from "@/lib/auth";
import { DOI_STAGES } from "@/data/doiData";
import {
  getStagePageData,
  loadStageData,
  saveStageData,
} from "@/data/doiStageData";
import {
  buildNextStageFormData,
  filterProjects,
  mergeProjectsWithDrafts,
} from "@/lib/projectDashboard";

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

function ProjectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate({ from: Route.fullPath });
  const { sscType: routeSSCType } = Route.useSearch();
  const visibleFilter = visibleSSCFilter(user?.role);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>("ALL");
  const [expandedStage, setExpandedStage] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>(null);
  const [draftProjects, setDraftProjects] = useState<
    Record<string, Partial<Project>>
  >({});
  const [doiRefresh, setDoiRefresh] = useState(0);

  const sscType = routeSSCType ?? "ALL";

  const mergedProjects = useMemo(
    () => mergeProjectsWithDrafts(PROJECTS, draftProjects),
    [draftProjects]
  );

  const projects = useMemo(
    () =>
      filterProjects({
        projects: mergedProjects,
        visibleFilter,
        sscType,
        status,
        query,
      }),
    [mergedProjects, visibleFilter, sscType, status, query]
  );

  const expandedIndex = DOI_COLUMNS.findIndex(
    (stage) => stage.key === expandedStage
  );

  const activeStage = expandedStage
    ? (DOI_COLUMNS.find((stage) => stage.key === expandedStage) ?? null)
    : null;

  const activeStageData = expandedStage
    ? getStagePageData(expandedStage)
    : null;

  const activeStageTitle = expandedStage
    ? (DOI_STAGES.find((stage) => stage.key === expandedStage)?.title ?? null)
    : null;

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

  function handleSaveEdit(value: string) {
    if (!editState) return;

    setDraftProjects((curr) => ({
      ...curr,
      [editState.projectId]: {
        ...(curr[editState.projectId] ?? {}),
        [editState.field]:
          editState.field === "requiredFTE" ? Number(value || 0) : value,
      },
    }));

    setEditState(null);
  }

  function isWorkPackageChecked(
    projectId: string,
    stageKey: string,
    wpId: number
  ) {
    const data = loadStageData(projectId, stageKey);
    if (!data?.checked) return true;
    return data.checked[wpId] !== false;
  }

  function toggleWorkPackage(
    projectId: string,
    stageKey: string,
    wpId: number
  ) {
    const current = loadStageData(projectId, stageKey);
    const currentlyChecked = !current?.checked
      ? true
      : current.checked[wpId] !== false;

    const next = buildNextStageFormData(current, wpId, currentlyChecked);
    saveStageData(projectId, stageKey, next);
    setDoiRefresh((v) => v + 1);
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
            navigate({
              search: (prev) => ({
                ...prev,
                sscType: value,
              }),
            })
          }
          status={status}
          onStatusChange={setStatus}
        />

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
      </div>

      <DashboardCellEditor
        open={!!editState}
        title="Update dashboard cell"
        label={editState?.label ?? ""}
        initialValue={editState?.value ?? ""}
        inputType={editState?.inputType ?? "text"}
        onClose={() => setEditState(null)}
        onSave={handleSaveEdit}
      />
    </div>
  );
}
