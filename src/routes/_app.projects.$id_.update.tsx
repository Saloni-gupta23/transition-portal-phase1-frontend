// routes/_app.projects.$id_.update.tsx
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Loader2,
  AlertCircle,
  GanttChartSquare,
} from "lucide-react";
import { toast } from "sonner";
import { Button, Card, CardHeader } from "@/components/ui-kit";
import {
  DOIPlanner,
  type DOIDateError,
} from "@/components/create-transition/doi-planner/DOIPlanner";
import { CustomSelect } from "@/components/CustomSelect";
import { JobPositionInput } from "@/components/projects/JobPositionInput";
import { useUpdateTransition } from "@/components/update-transition/useUpdateTransition";
import { GanttPreviewDialog } from "@/components/update-transition/GanttPreviewDialog";
import {
  getServiceAreaOptions,
  getVerticalOptions,
  isServiceAreaDisabled,
} from "@/lib/serviceAreaOptions";
import {
  validateDetailsStep,
  type DetailsStepErrors,
} from "@/components/create-transition/DetailsStep";
import type { NewTransitionForm } from "@/components/create-transition/types";
import { canUpdateTransition, useAuth } from "@/lib/auth";
import { DateInput } from "@/components/DateInput";
import { responsibleSscLabel } from "@/lib/utils";
import { getRunningStatusOptions } from "@/lib/runningStatus";

export const Route = createFileRoute("/_app/projects/$id_/update")({
  component: UpdateTransitionPage,
});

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

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-[11px] text-rag-red">
      <AlertCircle className="h-3 w-3 shrink-0" />
      {message}
    </p>
  );
}

function UpdateTransitionPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const editable = canUpdateTransition(user?.role);
  const {
    form,
    set,
    options,
    users,
    loading,
    submitting,
    submitError,
    currentDoi,
    handleUpdate,
  } = useUpdateTransition(id);

  // Hiring/FTE-release fields only matter once the second DOI (Budget) has
  // been started: either the transition has moved past stage 1, or something
  // has been entered for stage 2 (dates, workflow dates or a ticked workflow).
  const budget = form.doiPlan["budget"];
  const showHiringFields =
    currentDoi >= 2 ||
    !!(
      budget &&
      (budget.startDate ||
        budget.endDate ||
        Object.values(budget.checked ?? {}).some(Boolean) ||
        Object.values(budget.workflowDates ?? {}).some(
          (d) => d.startDate || d.endDate,
        ))
    );

  useEffect(() => {
    if (user && !editable) {
      navigate({ to: "/projects", replace: true });
    }
  }, [editable, navigate, user]);

  const [errors, setErrors] = useState<DetailsStepErrors>({});
  const [tried, setTried] = useState(false);
  // DOI date ranges the API would reject. The planner lists them inline; this
  // copy is what blocks the Update button.
  const [doiDateErrors, setDoiDateErrors] = useState<DOIDateError[]>([]);
  const [ganttOpen, setGanttOpen] = useState(false);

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

  const handleSubmit = async () => {
    const errs = validateDetailsStep(form as unknown as NewTransitionForm);
    setTried(true);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    // Every DOI stage/workflow PATCH is rejected with "end_date cannot be
    // before start_date", so stop here rather than half-saving the form.
    if (doiDateErrors.length > 0) {
      toast.warning(
        doiDateErrors.length === 1
          ? "A DOI date range is invalid"
          : `${doiDateErrors.length} DOI date ranges are invalid`,
        {
          id: "doi-plan-dates",
          description: "An end date cannot be before its start date.",
        },
      );
      return;
    }
    // Was fire-and-forget: nothing awaited the save, so a rejection surfaced
    // only as an unhandled promise.
    await handleUpdate();
  };

  if (!editable) return null;

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  const hasErrors = tried && Object.keys(errors).length > 0;

  return (
    <div className="space-y-6">
      {/* Sticky header */}
      <div className="sticky top-[-32px] z-20 -mx-4 md:-mx-8 -mt-6 md:-mt-8 flex items-center justify-between gap-3 border-b border-border bg-card/90 px-4 md:px-8 py-3 backdrop-blur shadow-sm">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setGanttOpen(true)}>
            <GanttChartSquare className="h-4 w-4" /> View Gantt chart
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Updating…
              </>
            ) : (
              <>
                <Check className="h-4 w-4" /> Update
              </>
            )}
          </Button>
        </div>
      </div>

      <GanttPreviewDialog
        transitionId={id}
        open={ganttOpen}
        onOpenChange={setGanttOpen}
      />

      {/* Validation banner */}
      {hasErrors && (
        <div className="flex items-start gap-3 rounded-lg border border-rag-red/30 bg-rag-red/5 px-4 py-3 text-sm text-rag-red">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Please fill in all required fields before updating.</span>
        </div>
      )}

      {/* DOI date problems — the Update button sits at the top of a long page,
          so repeat the planner's warning where the button is. */}
      {doiDateErrors.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-rag-red/30 bg-rag-red/5 px-4 py-3 text-sm text-rag-red">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">
              Fix the DOI dates below before updating — an end date cannot be
              before its start date.
            </p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[12px]">
              {doiDateErrors.map((err, i) => (
                <li
                  key={`${err.stageKey}-${err.workflowLabel ?? "stage"}-${i}`}
                >
                  <span className="font-medium">{err.stageLabel}</span>
                  {err.workflowLabel ? ` · ${err.workflowLabel}` : ""} —{" "}
                  {err.message}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {submitError && (
        <div className="rounded-lg border border-rag-red/30 bg-rag-red/10 px-4 py-2 text-sm text-rag-red">
          {submitError}
        </div>
      )}

      {/* Service Details */}
      <Card>
        <CardHeader title="Service Details" />
        <div className="grid gap-4 p-5 md:grid-cols-2">
          <div>
            <Label required>Function (SSC Type)</Label>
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
      </Card>

      {/* Capacity & Dates */}
      <Card>
        <CardHeader title="Capacity & Dates" />
        <div className="grid gap-4 p-5 md:grid-cols-2">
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
                if (form.goLivePlanned && e.target.value > form.goLivePlanned)
                  set("goLivePlanned", "");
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
              options={getRunningStatusOptions(options?.overallStatuses ?? [])}
              placeholder="Select running status"
              allowOther
            />
            <FieldError message={errors.overallStatus} />
          </div>
          <div>
            <Label>Go-live Actual Date</Label>
            <DateInput
              className={INPUT}
              value={form.goLiveActualDate}
              onKeyDown={blockKeyboard}
              onChange={(e) => set("goLiveActualDate", e.target.value)}
            />
          </div>
          {showHiringFields && (
            <>
              <div>
                <Label>FTE Release Date</Label>
                <DateInput
                  className={INPUT}
                  value={form.fteReleaseDate}
                  onKeyDown={blockKeyboard}
                  onChange={(e) => set("fteReleaseDate", e.target.value)}
                />
              </div>
              <div>
                <Label>Start Date as per Release</Label>
                <DateInput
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
                  allowOther
                />
              </div>
              <div>
                <Label>FTE Joining Date</Label>
                <DateInput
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
                  allowOther
                />
              </div>
            </>
          )}
        </div>
      </Card>

      {/* Team */}
      <Card>
        <CardHeader title="Team Assignment" />
        <div className="grid gap-4 p-5 md:grid-cols-2">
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
      </Card>

      {/* DOI Plan */}
      <Card>
        <CardHeader
          title="DOI Plan"
          subtitle="Existing workflow dates, completion and status are pre-loaded. The DOI status also drives the Gantt STATUS column."
        />
        <div className="p-5">
          <DOIPlanner
            plan={form.doiPlan}
            onChange={(plan) => set("doiPlan", plan)}
            projectStart={form.plannedStart}
            projectGoLive={form.goLivePlanned}
            showStatus
            onDateErrorsChange={setDoiDateErrors}
          />
        </div>
      </Card>

      <div className="pb-8" />
    </div>
  );
}
