//lib/projectDashboard.ts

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
