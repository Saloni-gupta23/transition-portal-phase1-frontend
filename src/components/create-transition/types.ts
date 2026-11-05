// components/create-transition/types.ts

import type { DOIPlan } from "./doi-planner/DOIPlanner";

export interface NewTransitionForm {
  unit: string;
  vertical: string;
  serviceArea: string;
  jobPosition: string;
  sscType: string;
  requiredFTE: string;
  capacityType: string;
  plannedStart: string;
  goLivePlanned: string;
  overallStatus: string;
  fteReleaseDate: string;
  startDateAsPerRelease: string;
  agreementDateToHireByHQ: string;
  fteJoiningDate: string;
  candidateName: string;
  hiringInlineWithHQRequirement: string;
  responsibleSSCUserId: string;
  responsibleSSCName: string;
  responsibleHQ: string;
  doiPlan: DOIPlan;
}

export const EMPTY_FORM: NewTransitionForm = {
  unit: "",
  vertical: "",
  serviceArea: "",
  jobPosition: "",
  sscType: "",
  requiredFTE: "",
  capacityType: "",
  plannedStart: "",
  goLivePlanned: "",
  overallStatus: "",
  fteReleaseDate: "",
  startDateAsPerRelease: "",
  agreementDateToHireByHQ: "",
  fteJoiningDate: "",
  candidateName: "",
  hiringInlineWithHQRequirement: "",
  responsibleSSCUserId: "",
  responsibleSSCName: "",
  responsibleHQ: "",
  doiPlan: {},
};

export const CREATE_STEPS = [
  { id: "details", label: "Details & Team" },
  { id: "doi", label: "DOI Plan" },
  { id: "review", label: "Review" },
] as const;

export const STEP_TITLES = ["Details & Team", "DOI Plan", "Review"] as const;
