// components/update-transition/types.ts

import type { DOIPlan } from "@/components/create-transition/doi-planner/DOIPlanner";

export interface UpdateTransitionForm {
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
  goLiveActualDate: string;
  doiPlan: DOIPlan;
}

export const EMPTY_UPDATE_FORM: UpdateTransitionForm = {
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
  goLiveActualDate: "",
  doiPlan: {},
};
