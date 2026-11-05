// components/project-detail/ProjectInfoGrid.tsx
import { Link } from "@tanstack/react-router";
import { Card } from "@/components/ui-kit";
import { responsibleSscLabel } from "@/lib/utils";
import type { ApiTransition } from "@/services/transitionService";
import { fmtDate } from "./utils";

interface ProjectInfoGridProps {
  transition: ApiTransition;
  canUpdate: boolean;
  project: {
    unit: string;
    vertical: string;
    serviceArea: string;
    jobPosition: string;
    responsibleSSC: string;
    responsibleHQ: string;
    requiredFTE: number;
    capacityType: string;
    plannedStart: string;
    goLivePlanned: string;
    overallStatus: string;
  };
}

export function ProjectInfoGrid({
  transition,
  canUpdate,
  project,
}: ProjectInfoGridProps) {
  const id = String(transition.id);

  const fields: [string, string][] = [
    ["Transition Code", transition.transition_code ?? "—"],
    ["Ref ID", transition.ref_id ?? "—"],
    ["Uniq ID", transition.uniq_id ?? "—"],
    ["Unit", project.unit],
    ["Vertical", project.vertical],
    ["Service Area", project.serviceArea],
    ["Job Position", project.jobPosition],
    [responsibleSscLabel(transition.ssc_type), project.responsibleSSC],
    ["Responsible HQ", project.responsibleHQ],
    ["Required FTE", String(project.requiredFTE || "—")],
    ["New Capacity / Relocation from HQ", project.capacityType],
    ["Planned Start Date", fmtDate(project.plannedStart)],
    ["FTE Release Date", fmtDate(transition.fte_release_date)],
    [
      "Start Date as per Release",
      fmtDate(transition.start_date_as_per_release),
    ],
    [
      "Agreement Date to Hire by HQ",
      transition.agreement_date_to_hire_by_hq ?? "—",
    ],
    ["FTE Joining Date", fmtDate(transition.fte_joining_date)],
    ["Candidate Name", transition.candidate_name ?? "—"],
    [
      "Hiring Inline with HQ Req.",
      transition.hiring_inline_with_hq_requirement ?? "—",
    ],
    ["Go-live Actual Date", fmtDate(transition.go_live_actual_date)],
    ["Status", project.overallStatus],
    ["Re", transition.re ?? "—"],
    ["Year", transition.transition_year ?? "—"],
  ];

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto w-full">
        <div
          className="grid gap-px bg-border"
          style={{
            // 22 columns — one per field, all on a single scrollable row
            gridTemplateColumns: [
              "120px", // Transition Code
              "120px", // Ref ID
              "120px", // Uniq ID
              "110px", // Unit
              "130px", // Vertical
              "180px", // Service Area
              "170px", // Job Position
              "150px", // Responsible SSC
              "150px", // Responsible HQ
              "110px", // Required FTE
              "230px", // New Capacity / Relocation from HQ
              "150px", // Planned Start Date
              "140px", // FTE Release Date
              "170px", // Start Date as per Release
              "190px", // Agreement Date to Hire by HQ
              "140px", // FTE Joining Date
              "150px", // Candidate Name
              "170px", // Hiring Inline with HQ Req.
              "160px", // Go-live Actual Date
              "130px", // Status
              "130px", // Re
              "100px", // Year
            ].join(" "),
            minWidth: "max-content",
          }}
        >
          {fields.map(([label, value]) => (
            <div
              key={label}
              className={
                canUpdate
                  ? "bg-card p-4 transition-colors hover:bg-muted/40"
                  : "bg-card p-4"
              }
            >
              {canUpdate ? (
                <Link
                  to="/projects/$id/update"
                  params={{ id }}
                  title="Click to update this transition"
                  className="block"
                >
                  <InfoField label={label} value={value} />
                </Link>
              ) : (
                <InfoField label={label} value={value} />
              )}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <>
      <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 break-words text-sm font-semibold text-foreground">
        {value || "—"}
      </div>
    </>
  );
}
