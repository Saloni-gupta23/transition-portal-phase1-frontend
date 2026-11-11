// routes/_app.projects.index.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, useEffect, useCallback } from "react";
import { Loader2 } from "lucide-react";
import {
  ProjectsToolbar,
  type SortOption,
} from "@/components/projects/ProjectsToolbar";
import { ProjectsTable } from "@/components/projects/ProjectsTable";
import { ArchiveConfirmDialog } from "@/components/projects/ArchiveConfirmDialog";
import { useTransitions } from "@/hooks/useTransitions";
import { useDoiStagesCache } from "@/hooks/useDoiStagesCache";
import { DOI_COLUMNS } from "@/components/projects/projects.constants";
import { DOI_STAGES } from "@/data/doiData";
import { getStagePageData, type DOIStagePageData } from "@/data/doiStageData";
import type { SSCType } from "@/data/mock";
import { canUpdateTransition, useAuth } from "@/lib/auth";
import { transitionService } from "@/services/transitionService";

type RagValue = "green" | "amber" | "red" | null;

interface ProjectsSearch {
  // Both optional. When they were required, every `<Link to="/projects">` and
  // `navigate({ to: "/projects" })` in the app had to pass a full search object
  // — 15 TypeScript errors, and easy to get wrong (the header search dropped
  // sscType entirely).
  sscType?: SSCType | "ALL";
  q?: string;
}

export const Route = createFileRoute("/_app/projects/")({
  validateSearch: (search: Record<string, unknown>): ProjectsSearch => ({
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
  // Pausing/cancelling is an update — everyone who can update can do it.
  const canCancel = canUpdateTransition(user?.role);
  const canUpdate = canUpdateTransition(user?.role);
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
  const [projectFilters, setProjectFilters] = useState<
    Partial<Record<string, string[] | null>>
  >({});
  const [expandedStage, setExpandedStage] = useState<string | null>(null);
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

  const {
    transitions: allTransitions,
    projects: allProjects,
    loading,
    reload,
    updateTransitionStatus,
  } = useTransitions({
    sscType: effectiveSscType,
    status,
    query,
    sort,
  });

  // Paused and cancelled transitions live on their own pages, not here.
  const transitions = useMemo(
    () =>
      allTransitions.filter(
        (t) => t.overall_status !== "Hold" && t.overall_status !== "Cancelled",
      ),
    [allTransitions],
  );
  const projects = useMemo(
    () =>
      allProjects.filter(
        (p) => p.overallStatus !== "Hold" && p.overallStatus !== "Cancelled",
      ),
    [allProjects],
  );

  const {
    doiStagesCache,
    doiRefresh,
    loadStagesFor,
    isWorkPackageChecked,
    getWorkflowDates,
    getWorkflowTickColor,
    getDoiBadgeColor,
    getDoiInProgress,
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

  // One effect, not two. The second was a duplicate keyed on `expandedStage`
  // with the same body; loadStages is now stable and de-duplicates in-flight
  // requests itself, so this no longer re-fires on every cache mutation.
  useEffect(() => {
    loadStagesFor(transitions.map((t) => t.id));
  }, [transitions, loadStagesFor]);

  const expandedIndex = DOI_COLUMNS.findIndex((s) => s.key === expandedStage);
  const activeStage = expandedStage
    ? (DOI_COLUMNS.find((s) => s.key === expandedStage) ?? null)
    : null;
  const activeStageTitle = expandedStage
    ? (DOI_STAGES.find((s) => s.key === expandedStage)?.title ?? null)
    : null;

  // Column headers come from the canonical stage definition, not from whichever
  // transition happened to be cached first (which is what Object.values(cache)[0]
  // did — arbitrary, and wrong as soon as two transitions had different labels).
  const activeStageData = useMemo(
    (): DOIStagePageData | undefined =>
      expandedStage ? getStagePageData(expandedStage) : undefined,
    [expandedStage],
  );

  const getTransitionRagStatus = useCallback(
    (projectId: string): RagValue => transitionRagMap[projectId] ?? null,
    [transitionRagMap],
  );

  const handleSetTransitionRag = useCallback(
    async (projectId: string, color: RagValue) => {
      setTransitionRagMap((prev) => ({ ...prev, [projectId]: color }));
      try {
        await transitionService.setGanttRag(Number(projectId), color);
        await reload();
      } catch (e) {
        console.error("Failed to set RAG/status", e);
        await reload();
      }
    },
    [reload],
  );

  const handleYearChange = useCallback(
    async (projectId: string, year: string) => {
      const plannedStart = projects.find(
        (project) => project.id === projectId,
      )?.plannedStart;

      let plannedStartDate: string | null = null;
      if (year) {
        const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(plannedStart ?? "");
        const month = dateParts ? Number(dateParts[2]) : 1;
        const day = dateParts ? Number(dateParts[3]) : 1;
        const lastDayOfMonth = new Date(Number(year), month, 0).getDate();
        plannedStartDate = `${year}-${String(month).padStart(2, "0")}-${String(
          Math.min(day, lastDayOfMonth),
        ).padStart(2, "0")}`;
      }

      try {
        await transitionService.update(Number(projectId), {
          planned_start_date: plannedStartDate,
        });
        await reload();
      } catch (e) {
        console.error("Failed to update planned start year", e);
        window.alert("Failed to update year. Please try again.");
        await reload();
      }
    },
    [projects, reload],
  );

  const handleCancel = useCallback(
    async (projectId: string, previousStatus: string) => {
      try {
        await transitionService.changeStatus(
          Number(projectId),
          "Cancelled",
          previousStatus,
        );
        await transitionService.setGanttRag(Number(projectId), "red");
        setTransitionRagMap((prev) => ({ ...prev, [projectId]: "red" }));
        updateTransitionStatus(Number(projectId), "Cancelled", "red");
        await reload();
      } catch (e) {
        console.error("Failed to cancel", e);
        await reload();
      }
    },
    [reload, updateTransitionStatus],
  );

  const handlePutOnHold = useCallback(
    async (projectId: string, previousStatus: string) => {
      try {
        await transitionService.changeStatus(
          Number(projectId),
          "Hold",
          previousStatus,
        );
        await transitionService.setGanttRag(Number(projectId), "amber");
        setTransitionRagMap((prev) => ({ ...prev, [projectId]: "amber" }));
        updateTransitionStatus(Number(projectId), "Hold", "amber");
        await reload();
      } catch (e) {
        console.error("Failed to put transition on hold", e);
        await reload();
      }
    },
    [reload, updateTransitionStatus],
  );

  // The inline cell editor that used to live here has been removed. It was
  // unreachable — ProjectRow never invoked the `onEdit` prop it was given, so
  // the modal could not open — and its save path mapped the Responsible SSC
  // *name* onto `responsible_tssc_user_id` via `Number(value)`, which yields
  // NaN (serialised as null, clearing the owner) or 0 (a foreign-key violation).
  // Cells navigate to the update page via ClickCell, which is the working path.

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
    <div className="h-full min-h-0">
      {/* No overflow-hidden here: the toolbar's Sort/Export dropdowns hang below
          the toolbar and were clipped by the card on short tables. Corner
          clipping is applied to the table wrapper instead. */}
      <div className="flex h-full min-h-0 flex-col rounded-[24px] border border-border bg-card shadow-card">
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
          onImported={reload}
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
          // overflow-clip, not hidden: hidden would stop StickyScrollX pinning.
          <div className="flex min-h-0 flex-1 overflow-clip rounded-b-[24px]">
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
              canUpdate={canUpdate}
              isViewer={isViewer}
              onArchive={handleArchiveRequest}
              onCancel={handleCancel}
              onHold={handlePutOnHold}
              isWorkPackageChecked={isWorkPackageChecked}
              getWorkflowDates={getWorkflowDates}
              getWorkflowTickColor={getWorkflowTickColor}
              getDoiBadgeColor={getDoiBadgeColor}
              getDoiInProgress={getDoiInProgress}
              getTransitionRagStatus={getTransitionRagStatus}
              onToggleWorkPackage={toggleWorkPackage}
              onWorkflowDatesUpdated={handleWorkflowDatesUpdated}
              onSetWorkflowTickColor={setWorkflowTickColor}
              onSetDoiBadgeColor={setDoiBadgeColor}
              onYearChange={handleYearChange}
              onSetTransitionRag={handleSetTransitionRag}
              rowKeySeed={doiRefresh}
              filters={projectFilters}
              onFilterChange={(key, values) =>
                setProjectFilters((current) => ({
                  ...current,
                  [key]: values,
                }))
              }
            />
          </div>
        )}
      </div>
      <ArchiveConfirmDialog
        target={archiveTarget}
        archiving={archiving}
        onConfirm={handleArchiveConfirm}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
