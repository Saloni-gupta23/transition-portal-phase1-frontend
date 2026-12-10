// routes/_app.projects.index.tsx - PURA CODE - PAGINATION FIXED
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, useEffect, useCallback, useRef } from "react";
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
import { canUpdateTransition, useAuth, getScopedSSC } from "@/lib/auth";
import { transitionService } from "@/services/transitionService";

type RagValue = "green" | "amber" | "red" | null;
interface ProjectsSearch {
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
    q:
      typeof search.q === "string" && search.q.trim() !== ""
        ? search.q
        : undefined,
  }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate({ from: Route.fullPath });
  const { sscType: routeSSCType, q: routeQ } = Route.useSearch();
  const sscType = routeSSCType ?? "ALL";
  const canArchive = user?.role === "TRANSITION_OWNER";
  const canCancel = canUpdateTransition(user?.role);
  const canUpdate = canUpdateTransition(user?.role);
  const isViewer = user?.role === "VIEWER";
  const scopedSSC = getScopedSSC(user);
  const lockedSSC =
    scopedSSC ??
    (user?.role === "TSSC_LEAD"
      ? "TSSC"
      : user?.role === "CSSC_LEAD"
        ? "CSSC"
        : user?.role === "ITSSC_LEAD"
          ? "ITSSC"
          : null);
  const displaySscType = lockedSSC ?? sscType;

  const [query, setQuery] = useState(routeQ ?? "");
  // "Search in page": browser-only filter over the rows already loaded.
  const [pageQuery, setPageQuery] = useState("");
  const [status, setStatus] = useState<string>("ALL");
  const [sort, setSort] = useState<SortOption>("newest_first");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [projectFilterState, setProjectFilterState] = useState<{
    sscType: SSCType | "ALL";
    filters: Partial<Record<string, string[] | null>>;
  }>({ sscType, filters: {} });
  const projectFilters =
    projectFilterState.sscType === sscType ? projectFilterState.filters : {};
  const [expandedStage, setExpandedStage] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [transitionRagMap, setTransitionRagMap] = useState<
    Record<string, RagValue>
  >({});

  // ✅ FIXED - Page sirf tab 1 pe jayega jab filter sach me badle, har render pe nahi
  const prevFilterKey = useRef("");
  const filterKey = `${sscType}|${status}|${query}|${sort}`;
  useEffect(() => {
    if (prevFilterKey.current && prevFilterKey.current !== filterKey)
      setPage(1);
    prevFilterKey.current = filterKey;
  }, [filterKey]);

  useEffect(() => {
    if ((routeQ ?? "") !== query) setQuery(routeQ ?? "");
  }, [routeQ]); // eslint-disable-line
  useEffect(() => {
    setProjectFilterState({ sscType, filters: {} });
  }, [sscType]);

  const handleSSCTypeChange = useCallback(
    (value: SSCType | "ALL") => {
      if (lockedSSC) return;
      setProjectFilterState({ sscType: value, filters: {} });
      navigate({ search: (previous) => ({ ...previous, sscType: value }) });
    },
    [navigate, lockedSSC],
  );

  const effectiveSscType = lockedSSC ?? sscType;

  const {
    transitions: allTransitions,
    projects: allProjects,
    loading,
    reload,
    updateTransitionStatus,
    total,
    totalPages: hookTotalPages,
    clampedPage,
    doiStages,
    from,
    to,
  } = useTransitions({
    ssc_type: effectiveSscType,
    status,
    q: query,
    sort,
    page,
    limit: pageSize,
  } as any);

  // The server clamps a page past the end (e.g. after a search shrinks the
  // list) to the last page; follow it so the pager and row numbers agree.
  useEffect(() => {
    if (clampedPage !== null) setPage(clampedPage);
  }, [clampedPage]);

  const transitions = useMemo(() => {
    const safe = Array.isArray(allTransitions) ? allTransitions : [];
    let list = safe.filter(
      (t) => t.overall_status !== "Hold" && t.overall_status !== "Cancelled",
    );
    if (lockedSSC)
      list = list.filter(
        (t: any) =>
          String(t.ssc_type ?? t.sscType ?? "").toUpperCase() === lockedSSC,
      );
    return list;
  }, [allTransitions, lockedSSC]);

  const projects = useMemo(() => {
    const safe = Array.isArray(allProjects) ? allProjects : [];
    let list = safe.filter(
      (p) => p.overallStatus !== "Hold" && p.overallStatus !== "Cancelled",
    );
    if (lockedSSC)
      list = list.filter((p) => (p.sscType ?? "").toUpperCase() === lockedSSC);
    return list;
  }, [allProjects, lockedSSC]);

  const totalPages =
    hookTotalPages ||
    Math.max(1, Math.ceil((total || projects.length) / pageSize));
  const startIndex = (page - 1) * pageSize; // ✅ Page 2 ke liye No. 21 se shuru hoga

  const {
    doiStagesCache,
    doiRefresh,
    loadStagesFor,
    primeStages,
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

  // The list response carries the DOI stages of its rows. loadStagesFor then
  // only fetches rows that came without them (a backend without include=doi).
  useEffect(() => {
    primeStages(doiStages);
    loadStagesFor(transitions.map((t) => t.id));
  }, [transitions, doiStages, primeStages, loadStagesFor]);

  const expandedIndex = DOI_COLUMNS.findIndex((s) => s.key === expandedStage);
  const activeStage = expandedStage
    ? (DOI_COLUMNS.find((s) => s.key === expandedStage) ?? null)
    : null;
  const activeStageTitle = expandedStage
    ? (DOI_STAGES.find((s) => s.key === expandedStage)?.title ?? null)
    : null;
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
      } catch {
        await reload();
      }
    },
    [reload],
  );

  const handleYearChange = useCallback(
    async (projectId: string, year: string) => {
      const plannedStart = projects.find(
        (p) => p.id === projectId,
      )?.plannedStart;
      let plannedStartDate: string | null = null;
      if (year) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(plannedStart ?? "");
        const month = m ? Number(m[2]) : 1;
        const day = m ? Number(m[3]) : 1;
        const last = new Date(Number(year), month, 0).getDate();
        plannedStartDate = `${year}-${String(month).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
      }
      try {
        await transitionService.update(Number(projectId), {
          planned_start_date: plannedStartDate,
        });
        await reload();
      } catch {
        await reload();
      }
    },
    [projects, reload],
  );

  const handleRunningStatusChange = useCallback(
    async (projectId: string, s: string) => {
      try {
        await transitionService.update(Number(projectId), {
          overall_status: s,
        });
        await reload();
      } catch {
        await reload();
      }
    },
    [reload],
  );

  const handleCancel = useCallback(
    async (projectId: string, prev: string) => {
      try {
        await transitionService.changeStatus(
          Number(projectId),
          "Cancelled",
          prev,
        );
        await transitionService.setGanttRag(Number(projectId), "red");
        setTransitionRagMap((p) => ({ ...p, [projectId]: "red" }));
        updateTransitionStatus(Number(projectId), "Cancelled", "red");
        await reload();
      } catch {
        await reload();
      }
    },
    [reload, updateTransitionStatus],
  );

  const handlePutOnHold = useCallback(
    async (projectId: string, prev: string) => {
      try {
        await transitionService.changeStatus(Number(projectId), "Hold", prev);
        await transitionService.setGanttRag(Number(projectId), "amber");
        setTransitionRagMap((p) => ({ ...p, [projectId]: "amber" }));
        updateTransitionStatus(Number(projectId), "Hold", "amber");
        await reload();
      } catch {
        await reload();
      }
    },
    [reload, updateTransitionStatus],
  );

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
    } catch {
    } finally {
      setArchiving(false);
    }
  }

  const pageNumbers = useMemo(() => {
    const pages: (number | "...")[] = [];
    for (let p = 1; p <= totalPages; p++) {
      if (p === 1 || p === totalPages || Math.abs(p - page) <= 2) pages.push(p);
      else if (pages[pages.length - 1] !== "...") pages.push("...");
    }
    return pages;
  }, [page, totalPages]);

  return (
    <div className="h-full min-h-0">
      <div className="flex h-full min-h-0 flex-col rounded-[24px] border border-border bg-card shadow-card">
        <div className="shrink-0">
          <ProjectsToolbar
            query={query}
            pageQuery={pageQuery}
            onPageQueryChange={setPageQuery}
            sscType={displaySscType}
            onSSCTypeChange={handleSSCTypeChange}
            status={status}
            onStatusChange={setStatus}
            sort={sort}
            onSortChange={setSort}
            lockedSSC={lockedSSC}
            projects={projects}
            doiStagesCache={doiStagesCache}
            onImported={reload}
          />
        </div>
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
          <div className="flex min-h-0 flex-1 flex-col overflow-clip rounded-b-[24px]">
            <ProjectsTable
              projects={projects}
              pageStart={startIndex}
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
              onRunningStatusChange={handleRunningStatusChange}
              onSetTransitionRag={handleSetTransitionRag}
              rowKeySeed={doiRefresh}
              filters={projectFilters}
              pageSearch={pageQuery}
              onFilterChange={(key, values) =>
                setProjectFilterState({
                  sscType,
                  filters: { ...projectFilters, [key]: values },
                })
              }
            />
            <div className="sticky bottom-0 z-20 flex shrink-0 items-center justify-between border-t border-border bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">
                Showing {from} to {to} of {total || projects.length} transitions
              </p>
              <div className="flex items-center gap-1">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                  className="rounded-md border px-2 py-1 text-xs disabled:opacity-50"
                >
                  Prev
                </button>
                {pageNumbers.map((p, i) =>
                  p === "..." ? (
                    <span
                      key={`dot-${i}`}
                      className="px-1 text-xs text-muted-foreground"
                    >
                      ...
                    </span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`rounded-md px-2.5 py-1 text-xs ${p === page ? "bg-teal-700 text-white" : "border"}`}
                    >
                      {p}
                    </button>
                  ),
                )}
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage(page + 1)}
                  className="rounded-md border px-2 py-1 text-xs disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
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
