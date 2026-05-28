// routes/_app.projects.new.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { Button, Card, CardHeader } from "@/components/ui-kit";
import { DOIPlanner } from "@/components/create-transition/doi-planner/DOIPlanner";
import { ReviewSummary } from "@/components/create-transition/ReviewSummary";
import { StepBar } from "@/components/create-transition/StepBar";
import { DetailsStep } from "@/components/create-transition/DetailsStep";
import { useNewTransition } from "@/components/create-transition/useNewTransition";
import { STEP_TITLES } from "@/components/create-transition/types";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/auth";

export type { NewTransitionForm } from "@/components/create-transition/types";

export const Route = createFileRoute("/_app/projects/new")({
  component: NewProject,
});

// Roles that are allowed to create transitions at all
// SSC_HEAD has R,U,A only per permissions table — no Create
// GLOBAL_BOARD has R,U,A only — no Create
const CAN_CREATE_ROLES: Role[] = [
  "TRANSITION_OWNER",
  "TSSC_LEAD",
  "ITSSC_LEAD",
  "CSSC_LEAD",
];

function NewProject() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Guard: redirect users who have no business here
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

  // Lock SSC type for lead roles:
  // TSSC_LEAD can only create TSSC, CSSC_LEAD → CSSC, ITSSC_LEAD → ITSSC
  const lockedSSCType =
    user?.role === "TSSC_LEAD"
      ? "TSSC"
      : user?.role === "CSSC_LEAD"
        ? "CSSC"
        : user?.role === "ITSSC_LEAD"
          ? "ITSSC"
          : null;

  // Auto-set the SSC type for locked roles on mount
  useEffect(() => {
    if (lockedSSCType && form.sscType !== lockedSSCType) {
      set("sscType", lockedSSCType);
    }
  }, [lockedSSCType]);

  if (!user || !CAN_CREATE_ROLES.includes(user.role)) {
    return null;
  }

  if (loadingOptions) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  // For lead roles, filter SSC type options to only their own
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
            />
          )}
          {step === 1 && (
            <DOIPlanner
              plan={form.doiPlan}
              onChange={(plan) => set("doiPlan", plan)}
              projectStart={form.plannedStart}
              projectEnd={form.plannedEnd}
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
            <Button onClick={next}>
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleCreate} disabled={submitting}>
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
