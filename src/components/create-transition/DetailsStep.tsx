// components/create-transition/DetailsStep.tsx
import { useMemo } from "react";
import { AlertCircle } from "lucide-react";
import { CustomSelect } from "@/components/CustomSelect";
import { JobPositionInput } from "@/components/projects/JobPositionInput";
import type { DropdownOptions, ApiUser } from "@/services/transitionService";
import {
  getServiceAreaOptions,
  getVerticalOptions,
  isServiceAreaDisabled,
} from "@/lib/serviceAreaOptions";
import type { NewTransitionForm } from "./types";
import { DateInput } from "@/components/DateInput";
import { responsibleSscLabel } from "@/lib/utils";
import { getRunningStatusOptions } from "@/lib/runningStatus";

const INPUT =
  "h-9 w-full rounded-md border border-border bg-card px-3 text-sm outline-none " +
  "focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors";

const INPUT_ERROR =
  "h-9 w-full rounded-md border border-rag-red bg-card px-3 text-sm outline-none " +
  "focus:border-rag-red focus:ring-2 focus:ring-rag-red/20 transition-colors";

const blockKeyboard = (e: React.KeyboardEvent) => e.preventDefault();

// Matches YES_NO_TBD in the backend's utils/constants.js. "No" was
// missing here while the column comment documented it.
const YES_NO_OPTIONS = ["Yes", "No", "TBD"];

function Label({
  children,
  required,
}: {
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
      {required && <span className="ml-1 text-rag-red">*</span>}
    </label>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-4 border-b border-border pb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
      {children}
    </h3>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-[11px] text-rag-red">
      <AlertCircle className="h-3 w-3 shrink-0" />
      {message}
    </p>
  );
}

export interface DetailsStepErrors {
  sscType?: string;
  capacityType?: string;
  requiredFTE?: string;
  overallStatus?: string;
  responsibleSSC?: string;
  responsibleHQ?: string;
}

/** required_fte is DECIMAL(4,2) and summed as a number, so words can't go in. */
function isValidFte(value: string) {
  const fte = Number(value);
  return Number.isFinite(fte) && fte >= 0 && fte <= 99.99;
}

export function validateDetailsStep(
  form: NewTransitionForm,
): DetailsStepErrors {
  const errors: DetailsStepErrors = {};
  if (!form.sscType) errors.sscType = "Function is required.";
  if (!form.capacityType) errors.capacityType = "Capacity type is required.";
  if (!form.requiredFTE) errors.requiredFTE = "Required FTE is required.";
  else if (!isValidFte(form.requiredFTE))
    errors.requiredFTE = "Required FTE must be a number from 0 to 99.99.";
  if (!form.overallStatus.trim())
    errors.overallStatus = "Running status is required.";
  // A listed user, or a typed-in name saved as `responsible_ssc_name`.
  if (!form.responsibleSSCUserId && !form.responsibleSSCName?.trim())
    errors.responsibleSSC = "Select or enter a responsible SSC owner.";
  if (!form.responsibleHQ?.trim())
    errors.responsibleHQ = "Responsible HQ is required.";
  return errors;
}

interface DetailsStepProps {
  form: NewTransitionForm;
  set: <K extends keyof NewTransitionForm>(
    key: K,
    val: NewTransitionForm[K],
  ) => void;
  options: DropdownOptions | null;
  users: ApiUser[];
  errors?: DetailsStepErrors;
}

export function DetailsStep({
  form,
  set,
  options,
  users,
  errors = {},
}: DetailsStepProps) {
  const ssc = form.sscType as "TSSC" | "CSSC" | "ITSSC" | "";

  const verticalOptions = useMemo(
    () => getVerticalOptions(options, ssc),
    [ssc, options],
  );

  const serviceAreaOptions = useMemo(
    () => getServiceAreaOptions(options, ssc, form.vertical),
    [ssc, form.vertical, options],
  );

  const serviceAreaDisabled = isServiceAreaDisabled(
    options,
    ssc,
    form.vertical,
  );

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <div className="space-y-8">
      {hasErrors && (
        <div className="flex items-start gap-3 rounded-lg border border-rag-red/30 bg-rag-red/5 px-4 py-3 text-sm text-rag-red">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Please fill in all required fields before continuing.</span>
        </div>
      )}

      {/* ── Service Details ───────────────────────────────────────────── */}
      <div>
        <SectionTitle>Service Details</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label required>Function</Label>
            <CustomSelect
              value={form.sscType}
              onChange={(v) => {
                set("sscType", v);
                set("vertical", "");
                set("serviceArea", "");
              }}
              options={options?.sscTypes ?? []}
              placeholder="Select function"
              allowOther
            />
            <FieldError message={errors.sscType} />
          </div>
          <div>
            <Label>Vertical</Label>
            <CustomSelect
              value={form.vertical}
              onChange={(v) => {
                set("vertical", v);
                set("serviceArea", "");
              }}
              options={verticalOptions}
              placeholder="Select vertical"
              allowOther
              disabled={!ssc}
            />
          </div>
          <div>
            <Label>Service Area</Label>
            <CustomSelect
              value={form.serviceArea}
              onChange={(v) => set("serviceArea", v)}
              options={serviceAreaOptions}
              placeholder="Select service area"
              searchable
              allowOther
              disabled={serviceAreaDisabled}
            />
          </div>
          <div>
            <Label>Unit</Label>
            <CustomSelect
              value={form.unit}
              onChange={(v) => set("unit", v)}
              options={options?.units ?? []}
              placeholder="Select unit"
              searchable
              allowOther
            />
          </div>
          <div>
            <Label>Job Position</Label>
            <JobPositionInput
              value={form.jobPosition}
              onChange={(v) => set("jobPosition", v)}
            />
          </div>
        </div>
      </div>

      {/* ── Capacity & Dates ──────────────────────────────────────────── */}
      <div>
        <SectionTitle>Capacity &amp; Dates</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label required>Capacity Type</Label>
            <CustomSelect
              value={form.capacityType}
              onChange={(v) => set("capacityType", v)}
              options={options?.capacityTypes ?? []}
              placeholder="Select type"
              allowOther
            />
            <FieldError message={errors.capacityType} />
          </div>
          <div>
            <Label required>Required FTE</Label>
            <CustomSelect
              value={form.requiredFTE}
              onChange={(v) => set("requiredFTE", v)}
              options={["0.5", "1"]}
              placeholder="Select FTE"
              allowOther
            />
            <FieldError message={errors.requiredFTE} />
          </div>
          <div>
            <Label>Planned Start Date</Label>
            <DateInput
              className={INPUT}
              value={form.plannedStart}
              onKeyDown={blockKeyboard}
              onChange={(e) => {
                set("plannedStart", e.target.value);
                if (form.goLivePlanned && e.target.value > form.goLivePlanned) {
                  set("goLivePlanned", "");
                }
              }}
            />
          </div>
          <div>
            <Label>Go live Planned date</Label>
            <DateInput
              className={INPUT}
              value={form.goLivePlanned}
              min={form.plannedStart || undefined}
              onKeyDown={blockKeyboard}
              onChange={(e) => set("goLivePlanned", e.target.value)}
            />
          </div>
          <div>
            <Label required>Running Status</Label>
            <CustomSelect
              value={form.overallStatus}
              onChange={(value) => set("overallStatus", value)}
              options={getRunningStatusOptions(
                options?.creatableStatuses ?? options?.overallStatuses ?? [],
              )}
              placeholder="Select running status"
              allowOther
            />
            <FieldError message={errors.overallStatus} />
          </div>
          <div>
            <Label>Candidate Name</Label>
            <input
              type="text"
              value={form.candidateName}
              onChange={(event) => set("candidateName", event.target.value)}
              placeholder="Enter candidate name"
              className={INPUT}
            />
          </div>
        </div>
      </div>

      {/* ── Team Assignment ───────────────────────────────────────────── */}
      <div>
        <SectionTitle>Team Assignment</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label required>{responsibleSscLabel(form.sscType)}</Label>
            <CustomSelect
              value={
                form.responsibleSSCUserId
                  ? (users.find(
                      (u) => u.id === Number(form.responsibleSSCUserId),
                    )?.full_name ?? form.responsibleSSCName)
                  : form.responsibleSSCName
              }
              onChange={(name) => {
                const matched = users.find((u) => u.full_name === name);
                if (matched) {
                  set("responsibleSSCUserId", String(matched.id));
                  set("responsibleSSCName", matched.full_name);
                } else {
                  set("responsibleSSCUserId", "");
                  set("responsibleSSCName", name);
                }
              }}
              options={users.map((u) => u.full_name)}
              placeholder="Select member"
              allowOther
              searchable
              allowTypedValue
            />
            <FieldError message={errors.responsibleSSC} />
          </div>
          <div>
            <Label required>Responsible HQ</Label>
            <input
              type="text"
              className={errors.responsibleHQ ? INPUT_ERROR : INPUT}
              value={form.responsibleHQ}
              onChange={(e) => set("responsibleHQ", e.target.value)}
              placeholder="Enter HQ responsible name"
            />
            <FieldError message={errors.responsibleHQ} />
          </div>
        </div>
      </div>
    </div>
  );
}
