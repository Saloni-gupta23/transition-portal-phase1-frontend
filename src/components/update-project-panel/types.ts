// components/update-project-panel/types.ts

export const OVERALL_STATUSES = [
  "Yet to Start",
  "In Process",
  "Hold",
  "Cut Over",
] as const;

export const INPUT_CLS =
  "h-9 w-full rounded-md border border-border bg-card px-3 text-sm outline-none " +
  "focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors";

export const SELECT_CLS = INPUT_CLS;

export interface EditState {
  overallStatus: string;
  plannedStart: string;
  responsibleHQ: string;
  results: string;
  nextSteps: string;
  criticalPoints: string;
}

export const EMPTY_EDIT_STATE: EditState = {
  overallStatus: "",
  plannedStart: "",
  responsibleHQ: "",
  results: "",
  nextSteps: "",
  criticalPoints: "",
};

export interface UpdateProjectPanelProps {
  project: {
    id: string;
    apiId: number;
    serviceArea: string;
    overallStatus: string;
    plannedStart: string;
    responsibleHQ: string;
    results: string[];
    nextSteps: string[];
    criticalPoints: string[];
    [key: string]: any;
  };
  open: boolean;
  onClose: () => void;
  onSave?: (updated: Partial<any>) => Promise<void>;
}
