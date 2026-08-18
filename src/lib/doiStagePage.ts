//lib/doiStagePage.ts

import type { Project } from "@/data/mock";
import type { DOIStageFormData } from "@/data/doiStageData";

export function getInitialNarrativeValue(value: string[] | undefined) {
  return Array.isArray(value) ? value.join("\n") : "";
}

export function buildDOIStageFormData(args: {
  checked: Record<number, boolean>;
  startDate: string;
  endDate: string;
  results: string;
  nextSteps: string;
  criticalPoints: string;
}): DOIStageFormData {
  return {
    checked: args.checked,
    startDate: args.startDate,
    endDate: args.endDate,
    results: args.results,
    nextSteps: args.nextSteps,
    criticalPoints: args.criticalPoints,
  };
}

export function getCompletionPct(
  checked: Record<number, boolean>,
  totalItems: number,
) {
  const checkedCount = Object.values(checked).filter(Boolean).length;
  return {
    checkedCount,
    completionPct:
      totalItems > 0 ? Math.round((checkedCount / totalItems) * 100) : 0,
  };
}

export function getSeededNarratives(project: Project) {
  return {
    results: getInitialNarrativeValue(project.results),
    nextSteps: getInitialNarrativeValue(project.nextSteps),
    criticalPoints: getInitialNarrativeValue(project.criticalPoints),
  };
}
