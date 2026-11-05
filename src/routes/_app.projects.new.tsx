// routes/_app.projects.new.tsx
import {
  createFileRoute,
  useBlocker,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button, Card, CardHeader } from "@/components/ui-kit";
import {
  DOIPlanner,
  type DOIDateError,
} from "@/components/create-transition/doi-planner/DOIPlanner";
import { ReviewSummary } from "@/components/create-transition/ReviewSummary";
import { StepBar } from "@/components/create-transition/StepBar";
import {
  DetailsStep,
  validateDetailsStep,
  type DetailsStepErrors,
} from "@/components/create-transition/DetailsStep";
import { useNewTransition } from "@/components/create-transition/useNewTransition";
import { STEP_TITLES } from "@/components/create-transition/types";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/auth";

export type { NewTransitionForm } from "@/components/create-transition/types";

export const Route = createFileRoute("/_app/projects/new")({
  component: NewProject,
});

const CAN_CREATE_ROLES: Role[] = [
  "TRANSITION_OWNER",
  "TSSC_LEAD",
  "ITSSC_LEAD",
  "CSSC_LEAD",
];

function NewProject() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    if (!CAN_CREATE_ROLES.includes(user.role)) {
      navigate({ to: "/projects" });
    }
  }, [user, navigate]);

  const {
    step,
    form,
    set,
    options,
    users,
    loadingOptions,
    submitting,
    submitError,
    next,
    prev,
    handleCreate,
    nav,
  } = useNewTransition();

  // Validation errors — only shown after user tries to continue
  const [detailsErrors, setDetailsErrors] = useState<DetailsStepErrors>({});
  const [triedNext, setTriedNext] = useState(false);
  // DOI date ranges the API would reject. The planner shows them inline; this
  // copy is what stops the user from leaving the step or submitting.
  const [doiDateErrors, setDoiDateErrors] = useState<DOIDateError[]>([]);

  const lockedSSCType =
    user?.role === "TSSC_LEAD"
      ? "TSSC"
      : user?.role === "CSSC_LEAD"
        ? "CSSC"
        : user?.role === "ITSSC_LEAD"
          ? "ITSSC"
          : null;

  useBlocker({
    shouldBlockFn: ({ action }) => action === "BACK",
    enableBeforeUnload: false,
  });

  useEffect(() => {
    if (lockedSSCType && form.sscType !== lockedSSCType) {
      set("sscType", lockedSSCType);
    }
  }, [lockedSSCType]);

  // Re-validate live once user has tried to continue
  useEffect(() => {
    if (triedNext) {
      setDetailsErrors(validateDetailsStep(form));
    }
  }, [form, triedNext]);

  const warnDoiDates = () => {
    toast.warning(
      doiDateErrors.length === 1
        ? "A DOI date range is invalid"
        : `${doiDateErrors.length} DOI date ranges are invalid`,
      {
        id: "doi-plan-dates",
        description: "An end date cannot be before its start date.",
      },
    );
  };

  const handleNext = () => {
    if (step === 0) {
      const errors = validateDetailsStep(form);
      setTriedNext(true);
      setDetailsErrors(errors);
      if (Object.keys(errors).length > 0) return; // block navigation
    }
    // The DOI plan is only rejected by the API on submit, so catch inverted
    // ranges before the user moves past the step that produced them.
    if (step === 1 && doiDateErrors.length > 0) {
      warnDoiDates();
      return;
    }
    next();
  };

  const handleSubmit = () => {
    if (doiDateErrors.length > 0) {
      warnDoiDates();
      return;
    }
    handleCreate();
  };

  if (!user || !CAN_CREATE_ROLES.includes(user.role)) return null;

  if (loadingOptions) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  const filteredOptions = options
    ? {
        ...options,
        sscTypes: lockedSSCType ? [lockedSSCType] : (options.sscTypes ?? []),
      }
    : options;

  return (
    <div className="animate-fade-in space-y-4">
      <StepBar current={step} />
      <Card>
        <CardHeader title={STEP_TITLES[step]} />
        <div className="p-5 md:p-6">
          {step === 0 && (
            <DetailsStep
              form={form}
              set={set}
              options={filteredOptions}
              users={users}
              errors={detailsErrors}
            />
          )}
          {step === 1 && (
            <DOIPlanner
              plan={form.doiPlan}
              onChange={(plan) => set("doiPlan", plan)}
              projectStart={form.plannedStart}
              projectGoLive={form.goLivePlanned}
              onDateErrorsChange={setDoiDateErrors}
            />
          )}
          {step === 2 && (
            <ReviewSummary
              form={form}
              options={filteredOptions}
              users={users}
            />
          )}
        </div>

        {/* The planner renders its own detailed list on step 1 */}
        {step === 2 && doiDateErrors.length > 0 && (
          <div className="mx-5 mb-4 flex items-start gap-3 rounded-lg border border-rag-red/30 bg-rag-red/5 px-4 py-3 text-sm text-rag-red">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">
                Fix the DOI dates before creating this transition.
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
          <div className="mx-5 mb-4 rounded-lg border border-rag-red/30 bg-rag-red/10 px-4 py-2 text-sm text-rag-red">
            {submitError}
          </div>
        )}

        {/* Navigation footer */}
        <div className="flex items-center justify-between border-t border-border px-5 py-4 md:px-6">
          <Button
            variant="ghost"
            onClick={step === 0 ? () => nav({ to: "/projects" }) : prev}
          >
            <ArrowLeft className="h-4 w-4" />
            {step === 0 ? "Back to dashboard" : "Back"}
          </Button>

          {step < 2 ? (
            <Button onClick={handleNext}>
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Creating…
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" /> Create Transition
                </>
              )}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
