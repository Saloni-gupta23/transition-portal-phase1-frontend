import { useMemo } from "react";
import type { Project } from "@/data/mock";
import { DOI_STAGES } from "@/data/doiData";
import { getStagePageData, loadStageData } from "@/data/doiStageData";

interface DOIStageMatrixProps {
  project: Project;
  stageKey: string;
}

type MatrixColumn = {
  id: number;
  label: string;
};

const GREEN = "#08b34b";
const BLUE = "#dbe9f8";
const BORDER = "#1f2937";

const LABEL_OVERRIDES: Record<string, string[]> = {
  "strategic-planning": [
    "Service demand defined and described and integrated into 5Y plan of SSC.",
  ],
  budget: [
    "Service profile is available",
    "SSC location and vertical are defined",
    "Service volumes (= charging volume / costs) and cost avoidance are evaluated",
    "HQ unit confirmed the absorption of the expected relevant costs (charging costs)",
    "Job description available",
    "Responsible HQ unit and TSSC are defined",
    "Communication to the respective location is completed",
  ],
  "operative-planning": [
    "Transition team is in place and kick-off has been conducted",
    "Milestone plan is available (incl. process description, training plan, knowledge transfer, test phase, communication)",
    "Recruiting plan & cost estimate (for recruitment) based on service profiles / job description are available",
    "Charging rate re-calculated (based on job description)",
    "The unit re-confirmed the absorption of the estimated relevant costs (charging costs)",
    "Release of recruitment is completed (by Global TSSC Head)",
  ],
  execution: [
    "Recruitment completed",
    "Training completed",
    "Knowledge transfer",
    "Cutover completed",
  ],
  monitoring: [
    "Services are P&L effective",
    "Monitoring of service effectivity is implemented",
  ],
};

function getColumns(stageKey: string): MatrixColumn[] {
  const page = getStagePageData(stageKey);
  const overrides = LABEL_OVERRIDES[stageKey];
  if (overrides?.length) {
    return overrides.map((label, index) => ({ id: index + 1, label }));
  }
  return (page?.workPackages ?? []).map((wp) => ({
    id: wp.id,
    label: wp.label,
  }));
}

export function DOIStageMatrix({ project, stageKey }: DOIStageMatrixProps) {
  const stage = DOI_STAGES.find((s) => s.key === stageKey);
  const saved = useMemo(
    () => loadStageData(project.id, stageKey),
    [project.id, stageKey]
  );
  const columns = useMemo(() => getColumns(stageKey), [stageKey]);

  if (!stage) {
    return (
      <div className="rounded-lg border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
        Stage table not found.
      </div>
    );
  }

  const allChecked = stage.stage < project.currentDOI;

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-sm">
      <table className="min-w-[1200px] w-full border-collapse text-[14px]">
        <thead>
          <tr>
            <th
              className="w-[120px] border px-4 py-4 text-left align-top text-[14px] font-bold"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              {`DOI ${stage.stage}`}
            </th>
            <th
              className="w-[140px] border px-4 py-4 text-left align-top text-[14px] font-bold"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              Start date
            </th>
            <th
              className="w-[140px] border px-4 py-4 text-left align-top text-[14px] font-bold"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              End date
            </th>
            {columns.map((column) => (
              <th
                key={column.id}
                className="min-w-[180px] border px-4 py-4 text-left align-top text-[14px] font-semibold leading-6"
                style={{ backgroundColor: BLUE, borderColor: BORDER }}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          <tr>
            <td
              className="border px-4 py-5 text-left text-[18px] font-semibold"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              X
            </td>
            <td
              className="border px-4 py-5 text-left text-[15px]"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              {saved?.startDate || project.plannedStart || ""}
            </td>
            <td
              className="border px-4 py-5 text-left text-[15px]"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              {saved?.endDate ||
                (stage.stage === 5
                  ? project.hypercareEnd
                  : project.cutoverDate) ||
                ""}
            </td>
            {columns.map((column) => (
              <td
                key={column.id}
                className="border px-4 py-5 text-center text-[18px]"
                style={{ borderColor: BORDER }}
              >
                {allChecked || saved?.checked?.[column.id] ? "x" : ""}
              </td>
            ))}
          </tr>

          <tr>
            <td
              className="border px-4 py-5 text-left text-[18px] font-semibold"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            >
              X
            </td>
            <td
              className="border px-4 py-5"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            />
            <td
              className="border px-4 py-5"
              style={{ backgroundColor: GREEN, borderColor: BORDER }}
            />
            {columns.map((column) => (
              <td
                key={column.id}
                className="border px-4 py-5 text-center text-[18px]"
                style={{ borderColor: BORDER }}
              >
                {allChecked || saved?.checked?.[column.id] ? "x" : ""}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
