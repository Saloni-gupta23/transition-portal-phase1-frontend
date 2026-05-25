import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { Button, Card, CardHeader } from "@/components/ui-kit";
import { PageHeader } from "@/components/AppLayout";
import { StepIndicator } from "@/components/create-transition/StepIndicator";
import {
  DOIPlanner,
  type DOIPlan,
} from "@/components/create-transition/DOIPlanner";
import { ReviewSummary } from "@/components/create-transition/ReviewSummary";
import {
  transitionService,
  type DropdownOptions,
  type ApiUser,
} from "@/services/transitionService";
import { CustomSelect } from "@/components/CustomSelect";

export const Route = createFileRoute("/_app/projects/new")({
  component: NewProject,
});

export interface NewTransitionForm {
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
  responsibleSSCName: string; // for "Other" free-text
  responsibleHQ: string;
  doiPlan: DOIPlan;
}

const EMPTY_FORM: NewTransitionForm = {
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

const INPUT =
  "h-9 w-full rounded-md border border-border bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors";

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </label>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-lg font-semibold tracking-tight text-foreground">
      {children}
    </h2>
  );
}

function NewProject() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<NewTransitionForm>(EMPTY_FORM);
  const [options, setOptions] = useState<DropdownOptions | null>(null);
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [opts, userList] = await Promise.all([
          transitionService.getDropdownOptions(),
          transitionService.getUsersList(),
        ]);
        setOptions(opts);
        setUsers(userList);
      } catch (e) {
        console.error("Failed to load options", e);
      } finally {
        setLoadingOptions(false);
      }
    };
    load();
  }, []);

  const set = <K extends keyof NewTransitionForm>(
    key: K,
    val: NewTransitionForm[K]
  ) => setForm((f) => ({ ...f, [key]: val }));

  const next = () => setStep((s) => Math.min(s + 1, 4));
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  const handleCreate = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      const payload = {
        unit: form.unit || undefined,
        vertical: form.vertical || undefined,
        service_area: form.serviceArea || undefined,
        job_position: form.jobPosition || undefined,
        ssc_type: form.sscType || undefined,
        required_fte: form.requiredFTE ? Number(form.requiredFTE) : undefined,
        capacity_type: form.capacityType || undefined,
        planned_start_date: form.plannedStart || undefined,
        planned_end_date: form.plannedEnd || undefined,
        overall_status: form.overallStatus || "Yet to Start",
        responsible_tssc_user_id: form.responsibleSSCUserId
          ? Number(form.responsibleSSCUserId)
          : undefined,
        responsible_hq_name: form.responsibleHQ || undefined,
        doiPlan:
          Object.keys(form.doiPlan).length > 0 ? form.doiPlan : undefined,
      };
      await transitionService.create(payload);
      nav({ to: "/projects" });
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to create transition."
      );
      setSubmitting(false);
    }
  };

  if (loadingOptions) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  const stepTitles = [
    "Service Details",
    "Capacity & Dates",
    "DOI Plan",
    "Team",
    "Review",
  ];

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Create Transition"
        subtitle="Capture the essential information to onboard a new SSC India transition"
      />
      <StepIndicator current={step} />
      <Card>
        <CardHeader title={stepTitles[step]} />
        <div className="p-5 md:p-6">
          {/* Step 0 — Service Details */}
          {step === 0 && (
            <div className="space-y-4">
              <SectionTitle>Service Details</SectionTitle>
              <div className="grid gap-4 md:grid-cols-2">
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
                  <Label>Vertical</Label>
                  <CustomSelect
                    value={form.vertical}
                    onChange={(v) => set("vertical", v)}
                    options={options?.verticals ?? []}
                    placeholder="Select vertical"
                    allowOther
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>Service Area</Label>
                  <CustomSelect
                    value={form.serviceArea}
                    onChange={(v) => set("serviceArea", v)}
                    options={options?.serviceAreas ?? []}
                    placeholder="Select service area"
                    searchable
                    allowOther
                  />
                </div>
                <div>
                  <Label>Job Position</Label>
                  <input
                    type="text"
                    className={INPUT}
                    value={form.jobPosition}
                    onChange={(e) => set("jobPosition", e.target.value)}
                    placeholder="Enter job position"
                  />
                </div>
                <div>
                  <Label>SSC Type</Label>
                  <CustomSelect
                    value={form.sscType}
                    onChange={(v) => set("sscType", v)}
                    options={options?.sscTypes ?? []}
                    placeholder="Select SSC type"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 1 — Capacity & Dates */}
          {step === 1 && (
            <div className="space-y-4">
              <SectionTitle>Capacity &amp; Dates</SectionTitle>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label>Capacity Type</Label>
                  <CustomSelect
                    value={form.capacityType}
                    onChange={(v) => set("capacityType", v)}
                    options={options?.capacityTypes ?? []}
                    placeholder="Select type"
                    allowOther
                  />
                </div>
                <div>
                  <Label>Required FTE</Label>
                  <CustomSelect
                    value={form.requiredFTE}
                    onChange={(v) => set("requiredFTE", v)}
                    options={["0.5", "1"]}
                    placeholder="Select FTE"
                    allowOther
                  />
                </div>
                <div>
                  <Label>Planned Start Date</Label>
                  <input
                    type="date"
                    className={INPUT}
                    value={form.plannedStart}
                    onChange={(e) => {
                      set("plannedStart", e.target.value);
                      if (form.plannedEnd && e.target.value > form.plannedEnd)
                        set("plannedEnd", "");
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
                    onChange={(e) => set("plannedEnd", e.target.value)}
                  />
                </div>
                <div>
                  <Label>Overall Status</Label>
                  <CustomSelect
                    value={form.overallStatus}
                    onChange={(v) => set("overallStatus", v)}
                    options={options?.overallStatuses ?? []}
                    placeholder="Select status"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2 — DOI Plan */}
          {step === 2 && (
            <div className="space-y-4">
              <SectionTitle>DOI Stage Plan</SectionTitle>

              <DOIPlanner
                plan={form.doiPlan}
                onChange={(plan) => set("doiPlan", plan)}
                projectStart={form.plannedStart}
                projectEnd={form.plannedEnd}
              />
            </div>
          )}

          {/* Step 3 — Team */}
          {step === 3 && (
            <div className="space-y-4">
              <SectionTitle>Team Assignment</SectionTitle>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label>Responsible SSC India</Label>
                  <CustomSelect
                    value={
                      form.responsibleSSCUserId
                        ? (users.find(
                            (u) => u.id === Number(form.responsibleSSCUserId)
                          )?.full_name ?? form.responsibleSSCName)
                        : form.responsibleSSCName
                    }
                    onChange={(name) => {
                      const u = users.find((u) => u.full_name === name);
                      if (u) {
                        set("responsibleSSCUserId", String(u.id));
                        set("responsibleSSCName", u.full_name);
                      } else {
                        // Custom "Other" value
                        set("responsibleSSCUserId", "");
                        set("responsibleSSCName", name);
                      }
                    }}
                    options={users.map((u) => u.full_name)}
                    placeholder="Select member"
                    allowOther
                  />
                </div>
                <div>
                  <Label>Responsible HQ</Label>
                  <input
                    type="text"
                    className={INPUT}
                    value={form.responsibleHQ}
                    onChange={(e) => set("responsibleHQ", e.target.value)}
                    placeholder="Enter HQ responsible name"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 4 — Review */}
          {step === 4 && (
            <ReviewSummary form={form} options={options} users={users} />
          )}
        </div>

        {submitError && (
          <div className="mx-5 mb-4 rounded-lg border border-rag-red/30 bg-rag-red/10 px-4 py-2 text-sm text-rag-red">
            {submitError}
          </div>
        )}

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
