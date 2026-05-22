import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Search, Funnel, Plus, Minus, Pencil } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/AppLayout";
import { DashboardCellEditor } from "@/components/DashboardCellEditor";
import { PROJECTS, type Project, type SSCType } from "@/data/mock";
import { useAuth, visibleSSCFilter } from "@/lib/auth";
import { DOI_STAGES } from "@/data/doiData";
import {
  getStagePageData,
  loadStageData,
  saveStageData,
  type DOIStageFormData,
} from "@/data/doiStageData";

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

type EditableField =
  | "unit"
  | "vertical"
  | "serviceArea"
  | "jobPosition"
  | "responsibleSSC"
  | "responsibleHQ"
  | "requiredFTE"
  | "capacityType"
  | "plannedStart"
  | "hypercareEnd";

type EditState = {
  projectId: string;
  field: EditableField;
  label: string;
  value: string;
  inputType?: "text" | "date";
} | null;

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

  const mergedProjects = useMemo(() => {
    return PROJECTS.map((project) => ({
      ...project,
      ...(draftProjects[project.id] ?? {}),
    }));
  }, [draftProjects]);

  const projects = useMemo(() => {
    return mergedProjects.filter((project) => {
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
  }, [mergedProjects, visibleFilter, sscType, status, query]);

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

    const next: DOIStageFormData = {
      checked: {
        ...(current?.checked ?? {}),
        [wpId]: !currentlyChecked,
      },
      startDate: current?.startDate ?? "",
      endDate: current?.endDate ?? "",
      results: current?.results ?? "",
      nextSteps: current?.nextSteps ?? "",
      criticalPoints: current?.criticalPoints ?? "",
    };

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
                              <div className="space-y-2">
                                <div>{wp.label}</div>
                                <div className="inline-flex items-center gap-2 text-[11px] font-medium normal-case tracking-normal text-black">
                                  <input
                                    type="checkbox"
                                    checked
                                    readOnly
                                    className="h-4 w-4 rounded border-slate-400"
                                  />
                                  Auto checked
                                </div>
                              </div>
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
                  key={`${project.id}-${doiRefresh}`}
                  project={project}
                  index={index}
                  expandedIndex={expandedIndex}
                  activeStage={activeStage}
                  activeStageData={activeStageData}
                  onEdit={openEditor}
                  isWorkPackageChecked={isWorkPackageChecked}
                  onToggleWorkPackage={toggleWorkPackage}
                />
              ))}
            </tbody>
          </table>
        </div>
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

function StatusDot({ status }: { status: Project["overallStatus"] }) {
  const cls =
    status === "In Process"
      ? "bg-[#99c80f] border-[#8ab30d]"
      : status === "Cut Over"
        ? "bg-[#99c80f] border-[#8ab30d]"
        : status === "Hold"
          ? "bg-[#f3af12] border-[#e29f0c]"
          : "bg-white border-[#d6dbe1]";

  return (
    <span
      className={`inline-block h-5 w-5 rounded-full border shadow-[0_1px_3px_rgba(0,0,0,0.12)] ${cls}`}
      aria-label={status}
      title={status}
    />
  );
}

function EditableCell({
  value,
  onEdit,
  className,
}: {
  value: string | number | undefined;
  onEdit: () => void;
  className: string;
}) {
  return (
    <td className={className}>
      <div className="flex items-start justify-between gap-2">
        <span>{value}</span>
        <button
          type="button"
          onClick={onEdit}
          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Edit cell"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </div>
    </td>
  );
}

function ProjectRow({
  project,
  index,
  expandedIndex,
  activeStage,
  activeStageData,
  onEdit,
  isWorkPackageChecked,
  onToggleWorkPackage,
}: {
  project: Project;
  index: number;
  expandedIndex: number;
  activeStage: (typeof DOI_COLUMNS)[number] | null;
  activeStageData: ReturnType<typeof getStagePageData>;
  onEdit: (
    projectId: string,
    field: EditableField,
    label: string,
    value: string | number | undefined,
    inputType?: "text" | "date"
  ) => void;
  isWorkPackageChecked: (
    projectId: string,
    stageKey: string,
    wpId: number
  ) => boolean;
  onToggleWorkPackage: (
    projectId: string,
    stageKey: string,
    wpId: number
  ) => void;
}) {
  return (
    <tr className="border-b border-border bg-card align-top transition-colors hover:bg-muted/20">
      <td className="border-r border-border px-3 py-4 text-sm font-medium text-foreground">
        <div className="flex items-start justify-between gap-2">
          <Link
            to="/projects/$id"
            params={{ id: project.id }}
            className="font-bold text-[#0000FF] hover:text-[#2B547E] hover:underline"
          >
            {index + 1}
          </Link>
        </div>
      </td>

      <EditableCell
        value={project.unit}
        onEdit={() => onEdit(project.id, "unit", "Unit", project.unit)}
        className="border-r border-border px-3 py-4 text-sm text-foreground"
      />
      <EditableCell
        value={project.vertical}
        onEdit={() =>
          onEdit(project.id, "vertical", "Vertical", project.vertical)
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.serviceArea}
        onEdit={() =>
          onEdit(project.id, "serviceArea", "Service Area", project.serviceArea)
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.jobPosition}
        onEdit={() =>
          onEdit(project.id, "jobPosition", "Job position", project.jobPosition)
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.responsibleSSC}
        onEdit={() =>
          onEdit(
            project.id,
            "responsibleSSC",
            "Responsible TSSC",
            project.responsibleSSC
          )
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.responsibleHQ}
        onEdit={() =>
          onEdit(
            project.id,
            "responsibleHQ",
            "Responsible HQ",
            project.responsibleHQ
          )
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.requiredFTE}
        onEdit={() =>
          onEdit(project.id, "requiredFTE", "Required FTE", project.requiredFTE)
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground"
      />
      <EditableCell
        value={project.capacityType}
        onEdit={() =>
          onEdit(
            project.id,
            "capacityType",
            "New capacity / relocation from HQ",
            project.capacityType
          )
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground break-words"
      />
      <EditableCell
        value={project.plannedStart}
        onEdit={() =>
          onEdit(
            project.id,
            "plannedStart",
            "Planned Start at SSC",
            project.plannedStart,
            "date"
          )
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground"
      />
      <EditableCell
        value={project.hypercareEnd || project.cutoverDate}
        onEdit={() =>
          onEdit(
            project.id,
            "hypercareEnd",
            "End date of SSC",
            project.hypercareEnd || project.cutoverDate,
            "date"
          )
        }
        className="border-r border-border px-3 py-4 text-sm text-foreground"
      />

      <td className="border-r border-border px-3 py-4 text-center text-sm">
        <StatusDot status={project.overallStatus} />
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

                {activeStageData.workPackages.map((wp) => {
                  const checked = isWorkPackageChecked(
                    project.id,
                    activeStage.key,
                    wp.id
                  );

                  return (
                    <td
                      key={`${project.id}-${activeStage.key}-${wp.id}`}
                      className="min-w-[280px] border-r border-border px-5 py-5 text-black"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 text-center text-xl font-semibold">
                          {checked ? "x" : ""}
                        </div>

                        <label className="inline-flex shrink-0 items-center justify-end gap-2 text-xs font-medium text-muted-foreground">
                          <span>Done</span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              onToggleWorkPackage(
                                project.id,
                                activeStage.key,
                                wp.id
                              )
                            }
                            className="h-4 w-4 rounded border-border"
                          />
                        </label>
                      </div>
                    </td>
                  );
                })}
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
