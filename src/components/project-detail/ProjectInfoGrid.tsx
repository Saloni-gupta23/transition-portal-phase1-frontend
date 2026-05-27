// components/project-detail/ProjectInfoGrid.tsx

import { Link } from "@tanstack/react-router";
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
  const id = String(transition.id);

  const fields: [string, string][] = [
    ["Transition Code", transition.transition_code ?? "—"],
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
    <Card className="overflow-hidden">
      {/* overflow-x-auto on this wrapper so the grid scrolls horizontally inside the card */}
      <div className="overflow-x-auto w-full">
        <div
          className="grid gap-px bg-border"
          style={{
            gridTemplateColumns:
              "120px 110px 130px 180px 170px 150px 150px 110px 230px 150px 150px 130px",
            minWidth: "max-content",
          }}
        >
          {fields.map(([label, value]) => (
            <Link
              key={label}
              to="/projects/$id/update"
              params={{ id }}
              title="Click to update this transition"
              className="bg-card p-4 transition-colors hover:bg-muted/40"
            >
              <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {label}
              </div>
              <div className="mt-1 break-words text-sm font-semibold text-foreground">
                {value || "—"}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </Card>
  );
}
