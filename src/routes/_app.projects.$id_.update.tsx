// routes/_app.projects.$id_.update.tsx
// Note: $id_ (with underscore) makes this a sibling of $id, not a child.
// This means it renders as a full standalone page without the $id layout.

import { createFileRoute, Link } from "@tanstack/react-router";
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

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-4 border-b border-border pb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
      {children}
    </h3>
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

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Page header with Update button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
            Update Transition
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            All existing values are pre-loaded. Edit what you need and click
            Update.
          </p>
        </div>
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

      {/* ── Service Details ─────────────────────────────────────── */}
      <Card>
        <CardHeader title="Service Details" />
        <div className="grid gap-4 p-5 md:grid-cols-2">
          <div>
            <Label>Function (SSC Type)</Label>
            <CustomSelect
              value={form.sscType}
              onChange={(v) => set("sscType", v)}
              options={options?.sscTypes ?? []}
              placeholder="Select function"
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
          <div>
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
        </div>
      </Card>

      {/* ── Capacity & Dates ────────────────────────────────────── */}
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
      </Card>

      {/* ── Team ────────────────────────────────────────────────── */}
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

      {/* ── DOI Plan ────────────────────────────────────────────── */}
      <Card>
        <CardHeader
          title="DOI Plan"
          subtitle="Existing workflow dates and completion are pre-loaded. Update as needed."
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

      {/* Bottom Update button */}
      <div className="flex justify-end pb-6">
        <Button onClick={handleUpdate} disabled={submitting} size="lg">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Updating…
            </>
          ) : (
            <>
              <Check className="h-4 w-4" /> Update Transition
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
