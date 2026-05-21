// components/DOIGantt.tsx
import { Link } from "@tanstack/react-router";
import type { Project, WorkPackageProgress } from "@/data/mock";
import { DOI_STAGES, STAGE_GRADIENT } from "@/data/doiData";
import { StatusDot } from "@/components/ui-kit";
import { cn } from "@/lib/utils";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const BRAND_TEAL = "#34a8b2";

function barClass(status: string) {
  switch (status) {
    case "green":
      return "bg-[#34a8b2]/70";
    case "amber":
      return "bg-rag-amber/70";
    case "red":
      return "bg-rag-red/70";
    default:
      return "bg-muted";
  }
}

function dotStatus(s: string): "green" | "amber" | "red" | "white" {
  if (s === "green") return "green";
  if (s === "amber") return "amber";
  if (s === "red") return "red";
  return "white";
}

const WP_LABEL_MAP: [string, string][] = [
  [
    "strategic planning",
    "Service identification: Potential & Process analyses, SSC Masterplan, Service Profile",
  ],
  ["budget", "Release of service implementation budget"],
  [
    "operative planning",
    "Kick-off of transitions with SSC locations & Creation of job descriptions, Release of recruitment",
  ],
  ["recruiting", "Recruiting"],
  ["training", "Preparation of training material, IT & space"],
  ["process", "Preparation of process & documentation"],
  ["documentation", "Preparation of process & documentation"],
  [
    "knowledge transfer",
    "Onboarding / Training / Knowledge transfer & Cut-over",
  ],
  ["onboarding", "Onboarding / Training / Knowledge transfer & Cut-over"],
  ["cut-over", "Onboarding / Training / Knowledge transfer & Cut-over"],
  ["cut over", "Onboarding / Training / Knowledge transfer & Cut-over"],
  ["hypercare", "Hypercare / Stabilization"],
  ["stabiliz", "Hypercare / Stabilization"],
  ["monitoring", "Tracking service effectivity & improvement"],
];

function wpLabel(name: string): string {
  const lower = String(name || "").toLowerCase();
  for (const [key, label] of WP_LABEL_MAP) {
    if (lower.includes(key)) return label;
  }
  return name || "Unnamed work package";
}

const STAGE_WP_MAP: Record<number, string[]> = {
  1: ["strategic planning"],
  2: ["budget"],
  3: ["operative planning"],
  4: [
    "recruiting",
    "training",
    "process",
    "documentation",
    "knowledge transfer",
    "onboarding",
    "cut-over",
    "cut over",
    "hypercare",
    "stabiliz",
  ],
  5: ["monitoring"],
};

function stageForWP(name: string): number {
  const lower = String(name || "").toLowerCase();
  for (const [stage, keywords] of Object.entries(STAGE_WP_MAP)) {
    if (keywords.some((k) => lower.includes(k))) return Number(stage);
  }
  return 4;
}

function sanitizeWorkPackages(project: Project): WorkPackageProgress[] {
  if (!Array.isArray(project?.workPackages)) return [];

  return project.workPackages.map((wp) => {
    const start = Number.isFinite(wp?.start)
      ? Math.max(0, Math.min(11, wp.start))
      : 0;
    const rawEnd = Number.isFinite(wp?.end)
      ? Math.max(0, Math.min(12, wp.end))
      : start + 1;
    const end = rawEnd <= start ? Math.min(12, start + 1) : rawEnd;
    const progress = Number.isFinite(wp?.progress)
      ? Math.max(0, Math.min(100, wp.progress))
      : 0;
    const status = wp?.status ?? "white";
    const name = wp?.name ?? "Unnamed work package";

    return { ...wp, name, start, end, progress, status };
  });
}

interface DOIGanttProps {
  project: Project;
}

export function DOIGantt({ project }: DOIGanttProps) {
  const wps = sanitizeWorkPackages(project);

  type GroupedStage = {
    stage: (typeof DOI_STAGES)[number];
    wps: WorkPackageProgress[];
  };

  const grouped: GroupedStage[] = DOI_STAGES.map((stage) => ({
    stage,
    wps: wps.filter((wp) => stageForWP(wp.name) === stage.stage),
  })).filter((g) => g.wps.length > 0);

  const deduped: GroupedStage[] = grouped.map(({ stage, wps: stageWps }) => {
    const seen = new Set<string>();
    const unique = stageWps.filter((wp) => {
      const label = wpLabel(wp.name);
      if (seen.has(label)) return false;
      seen.add(label);
      return true;
    });
    return { stage, wps: unique };
  });

  if (deduped.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
        No DOI work packages available for this project.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="min-w-[860px] w-full border-collapse text-[11px]">
        <thead>
          <tr>
            <th
              scope="col"
              className="w-[150px] border-r border-white/20 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRAND_TEAL }}
            >
              Degree of
              <br />
              Implementation (DOI)
            </th>
            <th
              scope="col"
              className="w-[210px] border-r border-white/20 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRAND_TEAL }}
            >
              Work packages
            </th>
            {MONTHS.map((m) => (
              <th
                key={m}
                scope="col"
                className="border-r border-white/20 px-0 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-white last:border-r-0"
                style={{ backgroundColor: BRAND_TEAL }}
              >
                {m}
              </th>
            ))}
            <th
              scope="col"
              className="w-[44px] px-2 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: BRAND_TEAL }}
            >
              Status
            </th>
          </tr>
        </thead>

        <tbody>
          {deduped.map(({ stage, wps: stageWps }) => {
            const isCurrent = stage.stage === project.currentDOI;
            const isComplete = stage.stage < project.currentDOI;
            const grad = STAGE_GRADIENT[stage.accent];

            return stageWps.map((wp, wpIdx) => (
              <tr
                key={`${stage.key}-${wpIdx}-${wp.name}`}
                className="border-t border-border/50 transition-colors hover:bg-muted/20"
              >
                {wpIdx === 0 && (
                  <td
                    rowSpan={stageWps.length}
                    className="align-middle border-r border-border/50 bg-card p-0"
                  >
                    <Link
                      to="/projects/$id/doi/$stage"
                      params={{ id: project.id, stage: stage.key }}
                      className="group relative flex h-full min-h-[36px] flex-col justify-center px-3 py-2.5 transition-colors hover:bg-muted/40"
                    >
                      <div
                        className={cn(
                          "absolute left-0 top-0 bottom-0 w-[3px] bg-gradient-to-b",
                          grad
                        )}
                      />
                      <div className="pl-2 flex items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                            isCurrent
                              ? `bg-gradient-to-br ${grad} text-white`
                              : isComplete
                                ? "text-white"
                                : "bg-muted text-muted-foreground"
                          )}
                          style={
                            isComplete && !isCurrent
                              ? { backgroundColor: BRAND_TEAL }
                              : undefined
                          }
                        >
                          {isComplete ? "✓" : stage.stage}
                        </span>
                        <span
                          className={cn(
                            "text-[11px] font-semibold leading-tight transition-colors group-hover:text-brand-deep",
                            isCurrent
                              ? "text-foreground"
                              : "text-muted-foreground"
                          )}
                        >
                          {stage.title}
                        </span>
                      </div>
                    </Link>
                  </td>
                )}

                <td className="border-r border-border/50 bg-card px-3 py-2 text-[11px] leading-snug text-foreground">
                  {wpLabel(wp.name)}
                </td>

                {Array.from({ length: 12 }).map((_, m) => {
                  const inRange = m >= wp.start && m < wp.end;
                  return (
                    <td
                      key={m}
                      className="relative h-8 border-r border-border/30 bg-card p-0 last:border-r-0"
                    >
                      {inRange && (
                        <div className="absolute inset-x-0.5 inset-y-1.5">
                          <div
                            className={cn(
                              "relative h-full overflow-hidden rounded-sm",
                              barClass(wp.status)
                            )}
                          >
                            <div
                              className="absolute inset-y-0 left-0 bg-foreground/15"
                              style={{ width: `${wp.progress}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </td>
                  );
                })}

                <td className="bg-card px-1 text-center align-middle">
                  <div className="flex justify-center">
                    <StatusDot status={dotStatus(wp.status)} />
                  </div>
                </td>
              </tr>
            ));
          })}
        </tbody>
      </table>

      <div className="flex flex-wrap items-center gap-3 border-t border-border/50 bg-surface px-3 py-2.5 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status="green" /> On track
        </span>
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status="amber" /> Delivery under risk
        </span>
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status="red" /> Delivery not achievable
        </span>
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status="white" /> Not started
        </span>
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status="go" /> Go Live
        </span>
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status="milestone" /> Milestone completed
        </span>
      </div>
    </div>
  );
}
