// routes/_app.projects.new.tsx

import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { Button, Card, CardHeader } from "@/components/ui-kit";
import { DOIPlanner } from "@/components/create-transition/doi-planner/DOIPlanner";
import { ReviewSummary } from "@/components/create-transition/ReviewSummary";
import { StepBar } from "@/components/create-transition/StepBar";
import { DetailsStep } from "@/components/create-transition/DetailsStep";
import { useNewTransition } from "@/components/create-transition/useNewTransition";
import { STEP_TITLES } from "@/components/create-transition/types";

// Re-export the form type so ReviewSummary and other consumers can import it
// from the route file as before (no breaking change)
export type { NewTransitionForm } from "@/components/create-transition/types";

export const Route = createFileRoute("/_app/projects/new")({
  component: NewProject,
});

function NewProject() {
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

  if (loadingOptions) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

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
              options={options}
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
            <ReviewSummary form={form} options={options} users={users} />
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
