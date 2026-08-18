//components/create-transition/ReviewSummary.tsx

import { DOI_STAGES, STAGE_SOFT_COLORS, STAGE_GRADIENT } from "@/data/doiData";
import { getStagePageData } from "@/data/doiStageData";
import type { NewTransitionForm } from "@/routes/_app.projects.new";
import type { DropdownOptions, ApiUser } from "@/services/transitionService";
import { cn } from "@/lib/utils";
import { CheckCircle2, AlertCircle } from "lucide-react";

interface ReviewSummaryProps {
  form: NewTransitionForm;
  options: DropdownOptions | null;
  users: ApiUser[];
}

function Row({ label, value }: { label: string; value?: string | number }) {
  return (
    <div className="flex items-start gap-3 border-b border-border py-2 last:border-0">
      <span className="w-40 shrink-0 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <span className="text-sm font-medium text-foreground">
        {value || "—"}
      </span>
    </div>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <div className="border-b border-border bg-surface px-4 py-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {title}
        </h4>
      </div>
      <div className="px-4 py-2">{children}</div>
    </div>
  );
}

export function ReviewSummary({ form, users }: ReviewSummaryProps) {
  const doiPlanned = DOI_STAGES.filter(
    (s) => form.doiPlan[s.key]?.startDate && form.doiPlan[s.key]?.endDate,
  ).length;

  const sscUserName = form.responsibleSSCUserId
    ? (users.find((u) => u.id === Number(form.responsibleSSCUserId))
        ?.full_name ?? "—")
    : "—";

  return (
    <div className="space-y-4">
      {doiPlanned < DOI_STAGES.length && (
        <div className="flex items-start gap-3 rounded-lg border border-rag-amber/30 bg-rag-amber/10 px-4 py-3 text-sm text-yellow-700 dark:text-yellow-400">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rag-amber" />
          <span>
            {DOI_STAGES.length - doiPlanned} DOI stage
            {DOI_STAGES.length - doiPlanned !== 1 ? "s" : ""} are missing dates.
            The transition will be created with incomplete DOI planning.
          </span>
        </div>
      )}
      {doiPlanned === DOI_STAGES.length && (
        <div className="flex items-center gap-2 rounded-lg border border-rag-green/30 bg-rag-green/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 text-rag-green" />
          All 5 DOI stages have planned dates. Ready to create.
        </div>
      )}

      <SectionCard title="Service Details">
        <Row label="Function" value={form.sscType} />
        <Row label="Vertical" value={form.vertical} />
        <Row label="Service Area" value={form.serviceArea} />
        <Row label="Unit" value={form.unit} />
        <Row label="Job Position" value={form.jobPosition} />
      </SectionCard>

      <SectionCard title="Capacity & Dates">
        <Row label="Capacity Type" value={form.capacityType} />
        <Row label="Required FTE" value={form.requiredFTE} />
        <Row label="Planned Start" value={form.plannedStart} />
        <Row label="Planned End" value={form.plannedEnd} />
        <Row label="Overall Status" value={form.overallStatus} />
        <Row label="FTE Release Date" value={form.fteReleaseDate} />
        <Row
          label="Start Date as per Release"
          value={form.startDateAsPerRelease}
        />
        <Row
          label="Agreement Date to Hire by HQ"
          value={form.agreementDateToHireByHQ}
        />
        <Row label="FTE Joining Date" value={form.fteJoiningDate} />
        <Row label="Candidate Name" value={form.candidateName} />
        <Row
          label="Hiring Inline with HQ Req."
          value={form.hiringInlineWithHQRequirement}
        />
      </SectionCard>

      <SectionCard title="Team">
        <Row label="Responsible SSC" value={sscUserName} />
        <Row label="Responsible HQ" value={form.responsibleHQ} />
      </SectionCard>

      <SectionCard title="DOI Stage Plan">
        <div className="space-y-3 py-2">
          {DOI_STAGES.map((stage) => {
            const dates = form.doiPlan[stage.key];
            const filled = dates?.startDate && dates?.endDate;
            const grad = STAGE_GRADIENT[stage.accent];
            const soft = STAGE_SOFT_COLORS[stage.accent];
            const workflows = getStagePageData(stage.key)?.workPackages ?? [];
            const completed = workflows.filter(
              (wp) => dates?.checked?.[wp.id],
            ).length;

            return (
              <div
                key={stage.key}
                className={cn(
                  "relative overflow-hidden rounded-lg border p-3",
                  filled
                    ? "border-rag-green/30 bg-rag-green/5"
                    : "border-border bg-surface",
                )}
              >
                <div
                  className={cn(
                    "absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r",
                    grad,
                  )}
                />
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="text-xs font-semibold text-foreground">
                      {stage.stage}. {stage.title}
                    </div>
                    <div className="mt-1 text-[11px] text-muted-foreground">
                      {filled ? (
                        <>
                          From{" "}
                          <span className="font-medium text-foreground">
                            {dates.startDate}
                          </span>
                          {" · "}To{" "}
                          <span className="font-medium text-foreground">
                            {dates.endDate}
                          </span>
                        </>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-medium",
                            soft,
                          )}
                        >
                          Not planned
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-[11px] font-medium text-muted-foreground">
                    {completed}/{workflows.length} workflows complete
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
