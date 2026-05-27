// components/project-detail/ProjectInfoGrid.tsx

import { Card } from "@/components/ui-kit";
import type { ApiTransition } from "@/services/transitionService";
import { fmtDate } from "./utils";

interface ProjectInfoGridProps {
  transition: ApiTransition;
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
    plannedEnd: string;
    overallStatus: string;
  };
}

export function ProjectInfoGrid({ transition, project }: ProjectInfoGridProps) {
  const fields: [string, string][] = [
    ["S. No", String(transition.id)],
    ["Unit", project.unit],
    ["Vertical", project.vertical],
    ["Service Area", project.serviceArea],
    ["Job position", project.jobPosition],
    ["Responsible SSC", project.responsibleSSC],
    ["Responsible HQ", project.responsibleHQ],
    ["Required FTE", String(project.requiredFTE || "—")],
    ["New capacity / relocation from HQ", project.capacityType],
    ["Planned Start", fmtDate(project.plannedStart)],
    ["Planned End", fmtDate(project.plannedEnd)],
    ["Status", project.overallStatus],
  ];

  return (
    <Card>
      <div className="overflow-x-auto">
        <div className="min-w-[1400px]">
          <div
            className="grid gap-px overflow-hidden rounded-xl bg-border"
            style={{
              gridTemplateColumns:
                "72px 110px 130px 180px 170px 150px 150px 110px 230px 150px 150px 130px",
            }}
          >
            {fields.map(([label, value]) => (
              <div key={label} className="bg-card p-4">
                <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {label}
                </div>
                <div className="mt-1 break-words text-sm font-semibold">
                  {value || "—"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
