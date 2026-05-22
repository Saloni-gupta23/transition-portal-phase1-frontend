import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button, Card, CardHeader } from "@/components/ui-kit";
import { PageHeader } from "@/components/AppLayout";
import { StepIndicator } from "@/components/create-transition/StepIndicator";
import {
  DOIPlanner,
  type DOIPlan,
} from "@/components/create-transition/DOIPlanner";
import { ReviewSummary } from "@/components/create-transition/ReviewSummary";
import {
  Field,
  TextInput,
  SelectInput,
  Textarea,
} from "@/components/create-transition/TransitionFormFields";
import {
  BUSINESS_UNITS,
  VERTICALS,
  SSC_TYPES,
  CAPACITY_TYPES,
  RESPONSIBLE_SSC_MEMBERS,
  RESPONSIBLE_HQ_MEMBERS,
  OVERALL_STATUSES,
} from "@/data/transitionData";

export const Route = createFileRoute("/_app/projects/new")({
  component: NewProject,
});

const SERVICE_AREA_OPTIONS = [
  "Approbation Management",
  "Component Change Coordination",
  "Technical Documentation (R&D)",
  "Product Data Management",
  "Electromechanical Development",
  "Electromechanical Laboratory",
  "Electronics Laboratory",
  "Business Intelligence - Competitor Conversion",
  "Business Intelligence - Market analysis",
  "Customer Service 1st level",
  "Product compliance: customer service",
  "After sales / complaint mgmt",
  "Product compliance: data quality analytics",
  "Production Documentation",
  "Customer Service ClipX planning software",
  "Customer Service ClipX System",
  "E-learning",
  "Industrial Engineering",
  "Product Management",
  "Project Management",
  "Cyber Security Testing",
  "Cyber Security  Development",
  "Firmware/Software development",
  "Firmware/Software testing",
  "Technical Documentation (Customer) / Technical Application / Engineering/ Editoring",
  "Assistancy",
  "Slide Factory",
  "Component Change Coordination & PCN Processing",
  "Technical Illustration",
  "Computer Generated Imagery, Image processing",
  "Substance Analytics and calibration Laboratory incl Data mgmt",
  "Quality Management and audit",
  "Software / Firmware development testing",
  "Software / Firmware development",
  "Quality Management",
  "Operative Purchasing (Disposition international)",
  "Project Management Support",
  "Quality Management / Production Support",
] as const;

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-lg font-semibold tracking-tight text-foreground">
      {children}
    </h2>
  );
}

export interface NewTransitionForm {
  unit: string;
  vertical: string;
  serviceArea: string;
  jobPosition: string;
  sscType: string;
  requiredFTE: number;
  capacityType: string;
  plannedStart: string;
  overallStatus: string;
  doiPlan: DOIPlan;
  responsibleSSC: string;
  responsibleHQ: string;
  notes?: string;
}

const EMPTY_FORM: NewTransitionForm = {
  unit: "",
  vertical: "",
  serviceArea: "",
  jobPosition: "",
  sscType: "",
  requiredFTE: 1,
  capacityType: "",
  plannedStart: "",
  overallStatus: "Yet to Start",
  doiPlan: {},
  responsibleSSC: "",
  responsibleHQ: "",
  notes: "",
};

function NewProject() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<NewTransitionForm>(EMPTY_FORM);

  const set = <K extends keyof NewTransitionForm>(
    key: K,
    val: NewTransitionForm[K]
  ) => setForm((f) => ({ ...f, [key]: val }));

  const next = () => setStep((s) => Math.min(s + 1, 4));
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  const handleCreate = () => {
    nav({ to: "/projects" });
  };

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Create Transition"
        subtitle="Capture the essential information to onboard a new SSC India transition"
      />

      <StepIndicator current={step} />

      <Card>
        <CardHeader
          title={
            [
              "Service Details",
              "Capacity & Dates",
              "DOI Plan",
              "Team",
              "Review",
            ][step]
          }
        />

        <div className="p-5 md:p-6">
          {step === 0 && (
            <div className="space-y-4">
              <SectionTitle>Service Details</SectionTitle>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Unit" required>
                  <SelectInput
                    value={form.unit}
                    onChange={(v) => set("unit", v)}
                    options={BUSINESS_UNITS}
                    placeholder="Select unit"
                  />
                </Field>
                <Field label="Vertical" required>
                  <SelectInput
                    value={form.vertical}
                    onChange={(v) => set("vertical", v)}
                    options={VERTICALS}
                    placeholder="Select vertical"
                  />
                </Field>
                <Field label="Service Area" required>
                  <SelectInput
                    value={form.serviceArea}
                    onChange={(v) => set("serviceArea", v)}
                    options={SERVICE_AREA_OPTIONS}
                    placeholder="Select service area"
                  />
                </Field>
                <Field label="Job Position" required>
                  <TextInput
                    value={form.jobPosition}
                    onChange={(v) => set("jobPosition", v)}
                    placeholder="Enter job position"
                  />
                </Field>
                <Field label="SSC Type" required>
                  <SelectInput
                    value={form.sscType}
                    onChange={(v) => set("sscType", v)}
                    options={SSC_TYPES}
                    placeholder="Select SSC type"
                  />
                </Field>
                <Field label="Notes" full>
                  <Textarea
                    value={form.notes ?? ""}
                    onChange={(v) => set("notes", v)}
                    placeholder="Optional notes"
                    rows={4}
                  />
                </Field>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <SectionTitle>Capacity & Dates</SectionTitle>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Capacity Type" required>
                  <SelectInput
                    value={form.capacityType}
                    onChange={(v) => set("capacityType", v)}
                    options={CAPACITY_TYPES}
                    placeholder="Select type"
                  />
                </Field>
                <Field
                  label="Required FTE"
                  required
                  hint="Full-time equivalents needed"
                >
                  <SelectInput
                    value={String(form.requiredFTE)}
                    onChange={(v) => set("requiredFTE", Number(v))}
                    options={["0.5", "1"]}
                    placeholder="Select FTE"
                  />
                </Field>
                <Field label="Planned Start at SSC" required>
                  <TextInput
                    type="date"
                    value={form.plannedStart}
                    onChange={(v) => set("plannedStart", v)}
                  />
                </Field>
                <Field label="Overall Status">
                  <SelectInput
                    value={form.overallStatus}
                    onChange={(v) => set("overallStatus", v)}
                    options={OVERALL_STATUSES}
                  />
                </Field>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <SectionTitle>DOI Stage Plan</SectionTitle>
              <p className="-mt-2 mb-2 text-sm text-muted-foreground">
                Set the planned start and end date for each DOI stage and
                complete stage workflows.
              </p>
              <DOIPlanner
                plan={form.doiPlan}
                onChange={(plan) => set("doiPlan", plan)}
                projectStart={form.plannedStart}
              />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <SectionTitle>Team Assignment</SectionTitle>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Responsible SSC India" required>
                  <SelectInput
                    value={form.responsibleSSC}
                    onChange={(v) => set("responsibleSSC", v)}
                    options={RESPONSIBLE_SSC_MEMBERS}
                    placeholder="Select member"
                  />
                </Field>
                <Field label="Responsible HQ" required>
                  <SelectInput
                    value={form.responsibleHQ}
                    onChange={(v) => set("responsibleHQ", v)}
                    options={RESPONSIBLE_HQ_MEMBERS}
                    placeholder="Select member"
                  />
                </Field>
              </div>
            </div>
          )}

          {step === 4 && <ReviewSummary form={form} />}
        </div>

        <div className="flex items-center justify-between border-t border-border px-5 py-4 md:px-6">
          <Button
            variant="ghost"
            onClick={step === 0 ? () => nav({ to: "/projects" }) : prev}
          >
            <ArrowLeft className="h-4 w-4" />
            {step === 0 ? "Back to dashboard" : "Back"}
          </Button>

          {step < 4 ? (
            <Button onClick={next}>
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleCreate}>
              <Check className="h-4 w-4" />
              Create Transition
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
