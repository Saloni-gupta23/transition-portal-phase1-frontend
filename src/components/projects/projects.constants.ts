//components/projects.constants.ts

import type { Project } from "@/data/mock";

export const DOI_COLUMNS = [
  { key: "strategic-planning", label: "DOI-1" },
  { key: "budget", label: "DOI-2" },
  { key: "operative-planning", label: "DOI-3" },
  { key: "execution", label: "DOI-4" },
  { key: "monitoring", label: "DOI-5" },
] as const;

export type DOIColumn = (typeof DOI_COLUMNS)[number];

export type EditableField =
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

export type EditState = {
  projectId: string;
  field: EditableField;
  label: string;
  value: string;
  inputType?: "text" | "date";
} | null;

export type ProjectStatus = Project["overallStatus"];
