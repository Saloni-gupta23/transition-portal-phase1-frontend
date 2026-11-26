//data/mock.ts

export type Role =
  | "GLOBAL_BOARD"
  | "SSC_HEAD"
  | "TRANSITION_OWNER"
  | "TRANSITION_SUPPORT"
  | "TSSC_LEAD"
  | "CSSC_LEAD"
  | "ITSSC_LEAD"
  | "VIEWER";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  initials: string;
}

// (Removed: USERS fixture array — unused, and duplicated the seeded users
//  in the backend's db/setup.sql with a stale email for Gaurav Mishra.)

// Matches backend role_key values exactly
export const ROLE_LABEL: Record<string, string> = {
  GLOBAL_BOARD: "Global SSC Board",
  SSC_HEAD: "SSC India Head",
  TRANSITION_OWNER: "Transition Manager",
  TRANSITION_SUPPORT: "Transition Support",
  TSSC_LEAD: "TSSC Lead",
  CSSC_LEAD: "CSSC Lead",
  ITSSC_LEAD: "ITSSC Lead",
  VIEWER: "Stakeholder Viewer",
};

export type SSCType = "TSSC" | "CSSC" | "ITSSC";
export type OverallStatus =
  | "Yet to Start"
  | "In Process"
  | "Hold"
  | "Cut Over"
  | "Inactive"
  | "Cancelled"
  | "Hired"
  | "Training"
  | "Go-live Planned"
  | "In Progress";
export type RAG = "Red" | "Amber" | "Green";
export type CapacityType =
  | "New Capacity"
  | "Relocation from HQ"
  | "Ramp-up"
  | "Replacement";

export interface WorkPackageProgress {
  name: string;
  start: number;
  end: number;
  progress: number;
  status: "red" | "amber" | "green" | "white";
}

export interface Project {
  id: string;
  /** Numeric primary key from the API. `id` is its string form. */
  apiId: number;
  transitionCode?: string;
  unit: string;
  vertical: string;
  serviceArea: string;
  jobPosition: string;
  sscType: SSCType;
  requiredFTE: number;
  capacityType: CapacityType | string;
  overallStatus: OverallStatus;
  currentDOI: number;
  rag: RAG;
  plannedStart: string;
  goLivePlanned: string;
  // ── Capacity / hiring fields ────────────────────────────────────────────
  fteReleaseDate: string;
  startDateAsPerRelease: string;
  agreementDateToHireByHQ: string;
  fteJoiningDate: string;
  candidateName: string;
  hiringInlineWithHQRequirement: string;
  // ────────────────────────────────────────────────────────────────────────
  cutoverDate: string;
  hypercareStart: string;
  hypercareEnd: string;
  ownerId: string;
  supportId: string;
  responsibleSSC: string;
  responsibleHQ: string;
  lastUpdated: string;
  workPackages: WorkPackageProgress[];
  results: string[];
  nextSteps: string[];
  criticalPoints: string[];
}

// (Removed: PROJECTS mock fixture — ~230 lines of fake data shipped into the
//  production bundle for a fully API-backed app, imported nowhere.)

export const KPI_LABELS: Record<OverallStatus, string> = {
  "Yet to Start": "Yet to Start",
  "In Process": "In Process",
  Hold: "Hold",
  "Cut Over": "Cut Over",
  Inactive: "Inactive",
  Cancelled: "Cancelled",
  Hired: "Hired",
  Training: "Training",
  "Go-live Planned": "Go-live Planned",
  "In Progress": "In Progress",
};
