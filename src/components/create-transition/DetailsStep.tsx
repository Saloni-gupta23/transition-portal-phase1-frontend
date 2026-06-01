// components/create-transition/DetailsStep.tsx
import { useMemo } from "react";
import { CustomSelect } from "@/components/CustomSelect";
import type { DropdownOptions, ApiUser } from "@/services/transitionService";
import type { NewTransitionForm } from "./types";

const INPUT =
  "h-9 w-full rounded-md border border-border bg-card px-3 text-sm outline-none " +
  "focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors";

const INPUT_DISABLED =
  "h-9 w-full rounded-md border border-border bg-muted/40 px-3 text-sm " +
  "text-muted-foreground cursor-not-allowed opacity-60";

// Prevent keyboard input on date fields — picker only
const blockKeyboard = (e: React.KeyboardEvent) => e.preventDefault();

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

interface DetailsStepProps {
  form: NewTransitionForm;
  set: <K extends keyof NewTransitionForm>(
    key: K,
    val: NewTransitionForm[K]
  ) => void;
  options: DropdownOptions | null;
  users: ApiUser[];
}

export function DetailsStep({ form, set, options, users }: DetailsStepProps) {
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

  return (
    <div className="space-y-8">
      {/* ── Service Details ───────────────────────────────────────────── */}
      <div>
        <SectionTitle>Service Details</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Function</Label>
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
            <input
              type="text"
              className={INPUT}
              value={form.jobPosition}
              onChange={(e) => set("jobPosition", e.target.value)}
              placeholder="Enter job position"
            />
          </div>
        </div>
      </div>

      {/* ── Capacity & Dates ──────────────────────────────────────────── */}
      <div>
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
            />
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

      {/* ── Team Assignment ───────────────────────────────────────────── */}
      <div>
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
      </div>
    </div>
  );
}
