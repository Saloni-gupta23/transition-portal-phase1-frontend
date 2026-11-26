import type { Project, SSCType } from "@/data/mock";
import type { DOIStageFormData } from "@/data/doiStageData";

interface FilterProjectsArgs {
  projects: Project[];
  visibleFilter: SSCType | "ALL";
  sscType: SSCType | "ALL";
  status: string;
  query: string;
}

export function filterProjects({
  projects,
  visibleFilter,
  sscType,
  status,
  query,
}: FilterProjectsArgs) {
  const normalizedQuery = query.trim().toLowerCase();

  return projects.filter((project) => {
    const matchesVisible =
      visibleFilter === "ALL" || project.sscType === visibleFilter;
    const matchesSSC = sscType === "ALL" || project.sscType === sscType;
    const matchesStatus = status === "ALL" || project.overallStatus === status;

    const text =
      `${project.unit} ${project.vertical} ${project.serviceArea} ${project.jobPosition} ${project.responsibleSSC} ${project.responsibleHQ}`.toLowerCase();

    const matchesQuery =
      normalizedQuery === "" || text.includes(normalizedQuery);

    return matchesVisible && matchesSSC && matchesStatus && matchesQuery;
  });
}

export function mergeProjectsWithDrafts(
  projects: Project[],
  drafts: Record<string, Partial<Project>>,
) {
  return projects.map((project) => ({
    ...project,
    ...(drafts[project.id] ?? {}),
  }));
}

export function buildNextStageFormData(
  current: DOIStageFormData | null,
  wpId: number,
  currentlyChecked: boolean,
): DOIStageFormData {
  return {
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
}

// ── SIDEBAR COUNTS - FIXED ──
export interface SidebarCounts {
  total: number;
  TSSC: number;
  CSSC: number;
  ITSSC: number;
}

export function getSidebarCounts(
  backendCounts: SidebarCounts | null | undefined,
  fallbackProjects: Project[]
): SidebarCounts {
  if (backendCounts && backendCounts.total > 0) {
    return backendCounts;
  }

  const normalize = (v: string | undefined | null) =>
    String(v || "").toUpperCase().trim();

  return {
    total: fallbackProjects.length,
    TSSC: fallbackProjects.filter((p) => normalize(p.sscType) === "TSSC").length,
    CSSC: fallbackProjects.filter((p) => normalize(p.sscType) === "CSSC").length,
    ITSSC: fallbackProjects.filter((p) => normalize(p.sscType) === "ITSSC").length,
  };
}

// ── PAGINATION - Google Jaisa - NAYA ──
export function paginateProjects<T>(projects: T[], page: number, limit = 20) {
  const total = projects.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const safePage = Math.min(Math.max(1, page), totalPages);
  const paginated = projects.slice((safePage - 1) * limit, safePage * limit);
  return { paginated, total, totalPages, safePage };
}

export function getPageNumbers(page: number, totalPages: number) {
  const pages: (number | "...")[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p <= 3) pages.push(p);
    else if (p === totalPages) pages.push(p);
    else if (Math.abs(p - page) <= 1) pages.push(p);
  }

  const result: (number | "...")[] = [];
  let prev = 0;
  for (const p of pages) {
    if (typeof p === "number" && prev !== 0 && p - prev > 1) result.push("...");
    result.push(p);
    if (typeof p === "number") prev = p;
  }
  return result;
}