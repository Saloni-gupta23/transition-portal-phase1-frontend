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
  plannedEnd: string;
  overallStatus: string;
  responsibleSSCUserId: string;
  responsibleSSCName: string;
  responsibleHQ: string;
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
  plannedEnd: "",
  overallStatus: "",
  responsibleSSCUserId: "",
  responsibleSSCName: "",
  responsibleHQ: "",
  doiPlan: {},
};
