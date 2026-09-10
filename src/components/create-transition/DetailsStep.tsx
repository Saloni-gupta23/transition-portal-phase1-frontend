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

export function validateDetailsStep(
  form: NewTransitionForm,
): DetailsStepErrors {
  const errors: DetailsStepErrors = {};
  if (!form.sscType) errors.sscType = "Function is required.";
  if (!form.capacityType) errors.capacityType = "Capacity type is required.";
  if (!form.requiredFTE) errors.requiredFTE = "Required FTE is required.";
  if (!form.overallStatus) errors.overallStatus = "Overall status is required.";
  // Must be a real user id, not just a name.
  //
  // `responsible_tssc_user_id` is a foreign key to users — there is no column
  // for a free-text owner. Accepting `responsibleSSCName` on its own let a
  // typed-in name pass validation and then be dropped from the payload, so the
  // form reported success and saved a transition with no owner at all.
  if (!form.responsibleSSCUserId)
    errors.responsibleSSC =
      "Select a responsible SSC India owner from the list.";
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
            />
            <FieldError message={errors.requiredFTE} />
          </div>
          <div>
            <Label>Planned Start Date</Label>
            <input
              type="date"
              className={INPUT}
              value={form.plannedStart}
              onKeyDown={blockKeyboard}
              onChange={(e) => {
                set("plannedStart", e.target.value);
                if (form.plannedEnd && e.target.value > form.plannedEnd) {
                  set("plannedEnd", "");
                }
              }}
            />
          </div>
          <div>
            <Label>Planned End Date</Label>
            <input
              type="date"
              className={INPUT}
              value={form.plannedEnd}
              min={form.plannedStart || undefined}
              onKeyDown={blockKeyboard}
              onChange={(e) => set("plannedEnd", e.target.value)}
            />
          </div>
          <div>
            <Label required>Overall Status</Label>
            <CustomSelect
              value={form.overallStatus}
              onChange={(v) => set("overallStatus", v)}
              // Creation is limited to the pre-cutover statuses; the full
              // list (Cut Over / Inactive / Cancelled) is only reachable from
              // the update form and the dashboard status dot.
              options={
                options?.creatableStatuses ?? options?.overallStatuses ?? []
              }
              placeholder="Select status"
            />
            <FieldError message={errors.overallStatus} />
          </div>
          <div>
            <Label>FTE Release Date</Label>
            <input
              type="date"
              className={INPUT}
              value={form.fteReleaseDate}
              onKeyDown={blockKeyboard}
              onChange={(e) => set("fteReleaseDate", e.target.value)}
            />
          </div>
          <div>
            <Label>Start Date as per Release</Label>
            <input
              type="date"
              className={INPUT}
              value={form.startDateAsPerRelease}
              onKeyDown={blockKeyboard}
              onChange={(e) => set("startDateAsPerRelease", e.target.value)}
            />
          </div>
          <div>
            <Label>Agreement Date to Hire by HQ (Stakeholder)</Label>
            <CustomSelect
              value={form.agreementDateToHireByHQ}
              onChange={(v) => set("agreementDateToHireByHQ", v)}
              options={YES_NO_OPTIONS}
              placeholder="Select"
            />
          </div>
          <div>
            <Label>FTE Joining Date</Label>
            <input
              type="date"
              className={INPUT}
              value={form.fteJoiningDate}
              onKeyDown={blockKeyboard}
              onChange={(e) => set("fteJoiningDate", e.target.value)}
            />
          </div>
          <div>
            <Label>Candidate Name</Label>
            <input
              type="text"
              className={INPUT}
              value={form.candidateName}
              onChange={(e) => set("candidateName", e.target.value)}
              placeholder="Enter candidate name"
            />
          </div>
          <div>
            <Label>Hiring Inline with HQ Requirement</Label>
            <CustomSelect
              value={form.hiringInlineWithHQRequirement}
              onChange={(v) => set("hiringInlineWithHQRequirement", v)}
              options={YES_NO_OPTIONS}
              placeholder="Select"
            />
          </div>
        </div>
      </div>

      {/* ── Team Assignment ───────────────────────────────────────────── */}
      <div>
        <SectionTitle>Team Assignment</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label required>Responsible SSC India</Label>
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
              searchable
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
