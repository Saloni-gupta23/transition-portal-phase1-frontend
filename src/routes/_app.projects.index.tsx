import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Search, Funnel, Plus, Minus } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/AppLayout";
import { StatusBadge } from "@/components/ui-kit";
import { PROJECTS, type Project, type SSCType } from "@/data/mock";
import { useAuth, visibleSSCFilter } from "@/lib/auth";
import { DOI_STAGES } from "@/data/doiData";
import { getStagePageData } from "@/data/doiStageData";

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

const DOI_COLUMNS = [
  { key: "strategic-planning", label: "DOI-1" },
  { key: "budget", label: "DOI-2" },
  { key: "operative-planning", label: "DOI-3" },
  { key: "execution", label: "DOI-4" },
  { key: "monitoring", label: "DOI-5" },
] as const;

function ProjectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate({ from: Route.fullPath });
  const { sscType: routeSSCType } = Route.useSearch();
  const visibleFilter = visibleSSCFilter(user?.role);

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>("ALL");
  const [expandedStage, setExpandedStage] = useState<string | null>(null);

  const sscType = routeSSCType ?? "ALL";

  const projects = useMemo(() => {
    return PROJECTS.filter((project) => {
      const matchesVisible =
        visibleFilter === "ALL" || project.sscType === visibleFilter;
      const matchesSSC = sscType === "ALL" || project.sscType === sscType;
      const matchesStatus =
        status === "ALL" || project.overallStatus === status;
      const text =
        `${project.unit} ${project.vertical} ${project.serviceArea} ${project.jobPosition} ${project.responsibleSSC} ${project.responsibleHQ}`.toLowerCase();
      const matchesQuery =
        query.trim() === "" || text.includes(query.toLowerCase());
      return matchesVisible && matchesSSC && matchesStatus && matchesQuery;
    });
  }, [visibleFilter, sscType, status, query]);

  const expandedIndex = DOI_COLUMNS.findIndex(
    (stage) => stage.key === expandedStage
  );
  const activeStage = expandedStage
    ? DOI_COLUMNS.find((stage) => stage.key === expandedStage)
    : null;
  const activeStageData = expandedStage
    ? getStagePageData(expandedStage)
    : null;
  const activeStageTitle = expandedStage
    ? DOI_STAGES.find((stage) => stage.key === expandedStage)?.title
    : null;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Transition master list across SSC projects"
      />

      <div className="overflow-hidden rounded-[24px] border border-border bg-card shadow-card">
        <div className="border-b border-border px-4 py-4 md:px-6">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative w-full xl:max-w-sm">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects"
                className="h-11 w-full rounded-2xl border border-border bg-background pl-11 pr-4 text-sm outline-none ring-ring/30 focus:border-ring focus:ring-2"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-border bg-background text-muted-foreground hover:bg-muted"
                aria-label="Filters"
                type="button"
              >
                <Funnel className="h-4 w-4" />
              </button>

              <select
                value={sscType}
                onChange={(e) =>
                  navigate({
                    search: (prev) => ({
                      ...prev,
                      sscType: e.target.value as SSCType | "ALL",
                    }),
                  })
                }
                className="h-11 rounded-2xl border border-border bg-background px-4 text-sm outline-none focus:border-ring"
              >
                <option value="ALL">All SSC Types</option>
                <option value="TSSC">TSSC</option>
                <option value="CSSC">CSSC</option>
                <option value="ITSSC">ITSSC</option>
              </select>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="h-11 rounded-2xl border border-border bg-background px-4 text-sm outline-none focus:border-ring"
              >
                <option value="ALL">All statuses</option>
                <option value="Yet to Start">Yet to Start</option>
                <option value="In Process">In Process</option>
                <option value="Hold">Hold</option>
                <option value="Cut Over">Cut Over</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-[3000px] w-full border-collapse">
            <thead>
              <tr className="bg-[#0a7c86] text-white">
                <th className="w-[60px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  S. No
                </th>
                <th className="w-[90px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  Unit
                </th>
                <th className="w-[95px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  Vertical
                </th>
                <th className="w-[140px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  Service Area
                </th>
                <th className="w-[130px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  Job position
                </th>
                <th className="w-[130px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  Responsible TSSC
                </th>
                <th className="w-[130px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  Responsible HQ
                </th>
                <th className="w-[90px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  Required FTE
                </th>
                <th className="w-[150px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  New capacity / relocation from HQ
                </th>
                <th className="w-[110px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  Planned Start at SSC
                </th>
                <th className="w-[110px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  End date of SSC
                </th>
                <th className="w-[110px] border-r border-white/10 px-3 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em]">
                  Status
                </th>

                {DOI_COLUMNS.map((stage, index) => {
                  const open = expandedStage === stage.key;
                  const insertBeforeThis = expandedIndex === index;
                  return (
                    <>
                      {insertBeforeThis && activeStageData && activeStage && (
                        <>
                          <th className="min-w-[110px] border-l-2 border-white/20 border-r border-white/10 bg-[#08b444] px-4 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em] text-black">
                            {activeStage.label}
                          </th>
                          <th className="min-w-[130px] border-r border-white/10 bg-[#08b444] px-4 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em] text-black">
                            Start date
                          </th>
                          <th className="min-w-[130px] border-r border-white/10 bg-[#08b444] px-4 py-4 text-left text-[12px] font-bold uppercase tracking-[0.08em] text-black">
                            End date
                          </th>
                          {activeStageData.workPackages.map((wp) => (
                            <th
                              key={`header-${activeStage.key}-${wp.id}`}
                              className="min-w-[280px] border-r border-slate-400 bg-[#d9e4f8] px-5 py-4 text-left text-[12px] font-bold leading-relaxed text-black"
                            >
                              {wp.label}
                            </th>
                          ))}
                        </>
                      )}

                      <th
                        key={stage.key}
                        className="w-[96px] border-r border-white/10 px-3 py-4 text-center text-[12px] font-bold uppercase tracking-[0.08em]"
                      >
                        <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedStage((curr) =>
                                curr === stage.key ? null : stage.key
                              )
                            }
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/50 bg-white/10 transition hover:bg-white/20"
                            aria-label={
                              open
                                ? `Hide ${stage.label}`
                                : `Show ${stage.label}`
                            }
                          >
                            {open ? (
                              <Minus className="h-4 w-4" />
                            ) : (
                              <Plus className="h-4 w-4" />
                            )}
                          </button>
                          <span>{stage.label}</span>
                        </div>
                      </th>
                    </>
                  );
                })}
              </tr>

              {expandedStage && activeStageTitle && activeStageData && (
                <tr className="border-b border-border bg-surface/70">
                  <td
                    colSpan={12 + expandedIndex}
                    className="px-4 py-3 text-sm text-muted-foreground"
                  />
                  <td
                    colSpan={activeStageData.workPackages.length + 3}
                    className="border-l-2 border-border px-4 py-3 text-sm font-medium text-foreground"
                  >
                    Selected view: {activeStageTitle}
                  </td>
                  <td
                    colSpan={DOI_COLUMNS.length - expandedIndex}
                    className="px-4 py-3 text-sm text-muted-foreground"
                  />
                </tr>
              )}
            </thead>

            <tbody>
              {projects.map((project, index) => (
                <ProjectRow
                  key={project.id}
                  project={project}
                  index={index}
                  expandedIndex={expandedIndex}
                  activeStage={activeStage}
                  activeStageData={activeStageData}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ProjectRow({
  project,
  index,
  expandedIndex,
  activeStage,
  activeStageData,
}: {
  project: Project;
  index: number;
  expandedIndex: number;
  activeStage: (typeof DOI_COLUMNS)[number] | null;
  activeStageData: ReturnType<typeof getStagePageData>;
}) {
  return (
    <tr className="border-b border-border bg-card align-top transition-colors hover:bg-muted/20">
      <td className="border-r border-border px-3 py-4 text-sm font-medium text-foreground">
        {index + 1}
      </td>
      <td className="border-r border-border px-3 py-4 text-sm text-foreground">
        {project.unit}
      </td>
      <td className="border-r border-border px-3 py-4 text-sm text-foreground break-words">
        {project.vertical}
      </td>
      <td className="border-r border-border px-3 py-4 text-sm text-foreground break-words">
        <Link
          to="/projects/$id"
          params={{ id: project.id }}
          className="font-medium text-brand-deep hover:underline"
        >
          {project.serviceArea}
        </Link>
      </td>
      <td className="border-r border-border px-3 py-4 text-sm text-foreground break-words">
        {project.jobPosition}
      </td>
      <td className="border-r border-border px-3 py-4 text-sm text-foreground break-words">
        {project.responsibleSSC}
      </td>
      <td className="border-r border-border px-3 py-4 text-sm text-foreground break-words">
        {project.responsibleHQ}
      </td>
      <td className="border-r border-border px-3 py-4 text-sm text-foreground">
        {project.requiredFTE}
      </td>
      <td className="border-r border-border px-3 py-4 text-sm text-foreground break-words">
        {project.capacityType}
      </td>
      <td className="border-r border-border px-3 py-4 text-sm text-foreground">
        {project.plannedStart}
      </td>
      <td className="border-r border-border px-3 py-4 text-sm text-foreground">
        {project.hypercareEnd || project.cutoverDate}
      </td>
      <td className="border-r border-border px-3 py-4 text-sm">
        <StatusBadge status={project.overallStatus} />
      </td>

      {DOI_COLUMNS.map((stage, indexInLoop) => {
        const stageNumber =
          DOI_STAGES.find((s) => s.key === stage.key)?.stage ?? 0;
        const active = project.currentDOI === stageNumber;
        const done = project.currentDOI > stageNumber;
        const insertBeforeThis = expandedIndex === indexInLoop;

        return (
          <>
            {insertBeforeThis && activeStage && activeStageData && (
              <>
                <td className="min-w-[110px] border-l-2 border-r border-border bg-[#08b444] px-4 py-5 text-xl font-semibold text-black">
                  X
                </td>
                <td className="min-w-[130px] border-r border-border bg-[#08b444] px-4 py-5 text-sm text-black">
                  {project.plannedStart}
                </td>
                <td className="min-w-[130px] border-r border-border bg-[#08b444] px-4 py-5 text-sm text-black">
                  {project.hypercareEnd || project.cutoverDate}
                </td>
                {activeStageData.workPackages.map((wp) => (
                  <td
                    key={`${project.id}-${activeStage.key}-${wp.id}`}
                    className="min-w-[280px] border-r border-border px-5 py-5 text-center text-xl text-black"
                  >
                    x
                  </td>
                ))}
              </>
            )}

            <td
              key={stage.key}
              className="border-r border-border px-3 py-4 text-center"
            >
              <span
                className={[
                  "inline-flex min-w-[72px] items-center justify-center rounded-full border px-3 py-1 text-xs font-semibold",
                  active
                    ? "border-brand/30 bg-brand-soft text-brand-deep"
                    : done
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-border bg-muted text-muted-foreground",
                ].join(" ")}
              >
                {done ? "Done" : active ? "Current" : "Open"}
              </span>
            </td>
          </>
        );
      })}
    </tr>
  );
}
