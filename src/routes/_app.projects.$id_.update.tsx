// routes/_app.projects.$id_.update.tsx
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { Button, Card, CardHeader } from "@/components/ui-kit";
import { DOIPlanner } from "@/components/create-transition/doi-planner/DOIPlanner";
import { CustomSelect } from "@/components/CustomSelect";
import { useUpdateTransition } from "@/components/update-transition/useUpdateTransition";

export const Route = createFileRoute("/_app/projects/$id_/update")({
  component: UpdateTransitionPage,
});

const INPUT =
  "h-9 w-full rounded-md border border-border bg-card px-3 text-sm outline-none " +
  "focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors";

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </label>
  );
}

function UpdateTransitionPage() {
  const { id } = Route.useParams();
  const {
    form,
    set,
    options,
    users,
    loading,
    submitting,
    submitError,
    handleUpdate,
  } = useUpdateTransition(id);

  const ssc = form.sscType as "TSSC" | "CSSC" | "ITSSC" | "";

  const verticalOptions = useMemo(() => {
    if (!ssc) return [];
    return options?.verticalsBySSC?.[ssc] ?? [];
  }, [ssc, options]);

  const serviceAreaOptions = useMemo(() => {
    if (!ssc) return [];
    if (ssc === "TSSC" && form.vertical) {
      const byVertical = (options as any)?.serviceAreasByTSSCVertical?.[
        form.vertical
      ];
      if (byVertical?.length) return byVertical;
      return [];
    }
    return options?.serviceAreasBySSC?.[ssc] ?? [];
  }, [ssc, form.vertical, options]);

  const serviceAreaDisabled = !ssc || (ssc === "TSSC" && !form.vertical);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Sticky header ── */}
      <div className="sticky top-[-32px] z-20 -mx-4 md:-mx-8 -mt-6 md:-mt-8 flex items-center justify-between gap-3 border-b border-border bg-card/90 px-4 md:px-8 py-3 backdrop-blur shadow-sm">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        <Button onClick={handleUpdate} disabled={submitting}>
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

      {submitError && (
        <div className="rounded-lg border border-rag-red/30 bg-rag-red/10 px-4 py-2 text-sm text-rag-red">
          {submitError}
        </div>
      )}

      {/* Service Details */}
      <Card>
        <CardHeader title="Service Details" />
        <div className="grid gap-4 p-5 md:grid-cols-2">
          {/* Function — always enabled */}
          <div>
            <Label>Function (SSC Type)</Label>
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
          </div>

          {/* Vertical — disabled until function selected */}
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

          {/* Service Area — disabled until function (and for TSSC, vertical) selected */}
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

          {/* Unit */}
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

          {/* Job Position */}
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
        </div>
      </Card>

      {/* Capacity & Dates */}
      <Card>
        <CardHeader title="Capacity & Dates" />
        <div className="grid gap-4 p-5 md:grid-cols-2">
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
      </Card>

      {/* Team */}
      <Card>
        <CardHeader title="Team Assignment" />
        <div className="grid gap-4 p-5 md:grid-cols-2">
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
      </Card>

      {/* DOI Plan */}
      <Card>
        <CardHeader
          title="DOI Plan"
          subtitle="Existing workflow dates and completion are pre-loaded."
        />
        <div className="p-5">
          <DOIPlanner
            plan={form.doiPlan}
            onChange={(plan) => set("doiPlan", plan)}
            projectStart={form.plannedStart}
            projectEnd={form.plannedEnd}
          />
        </div>
      </Card>

      <div className="pb-8" />
    </div>
  );
}
