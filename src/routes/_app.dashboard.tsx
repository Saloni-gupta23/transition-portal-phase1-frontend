import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useState } from "react";
import {
  Card,
  CardHeader,
  KpiCard,
  RagBadge,
  StatusBadge,
} from "@/components/ui-kit";
import { PROJECTS, ROLE_LABEL, type Project } from "@/data/mock";
import { useAuth, visibleSSCFilter } from "@/lib/auth";
import { PageHeader } from "@/components/AppLayout";

export const Route = createFileRoute("/_app/dashboard")({
  component: Dashboard,
});

type SortOption = "all" | "in-process" | "cut-over" | "newest" | "oldest";

const SORT_LABELS: Record<SortOption, string> = {
  all: "All Projects",
  "in-process": "In Progress",
  "cut-over": "Completed",
  newest: "Newest → Oldest",
  oldest: "Oldest → Newest",
};

function applySort(projects: Project[], sort: SortOption): Project[] {
  let result = [...projects];
  if (sort === "in-process")
    return result.filter((p) => p.overallStatus === "In Process");
  if (sort === "cut-over")
    return result.filter((p) => p.overallStatus === "Cut Over");
  if (sort === "newest")
    return result.sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));
  if (sort === "oldest")
    return result.sort((a, b) => a.lastUpdated.localeCompare(b.lastUpdated));
  return result;
}

function Dashboard() {
  const { user } = useAuth();
  const filter = visibleSSCFilter(user?.role);
  const projects = PROJECTS.filter(
    (p) => filter === "ALL" || p.sscType === filter
  );

  const [sort, setSort] = useState<SortOption>("all");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const totalFTE = projects.reduce((s, p) => s + p.requiredFTE, 0);
  const counts = {
    yet: projects.filter((p) => p.overallStatus === "Yet to Start").length,
    inp: projects.filter((p) => p.overallStatus === "In Process").length,
    hold: projects.filter((p) => p.overallStatus === "Hold").length,
    cut: projects.filter((p) => p.overallStatus === "Cut Over").length,
  };

  const critical = projects.filter((p) => p.rag === "Red").length;

  const allSscTypes = ["TSSC", "CSSC", "ITSSC"] as const;
  const visibleSscTypes =
    filter === "ALL" ? allSscTypes : allSscTypes.filter((t) => t === filter);

  const sscDist: Record<string, number> = { TSSC: 0, CSSC: 0, ITSSC: 0 };
  projects.forEach((p) => (sscDist[p.sscType] = (sscDist[p.sscType] ?? 0) + 1));
  const max = Math.max(...visibleSscTypes.map((t) => sscDist[t]), 1);

  const sortedProjects = applySort(projects, sort);

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(" ")[0] ?? "Team"}`}
        subtitle={
          user
            ? `${ROLE_LABEL[user.role]} · India SSC operational overview`
            : ""
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard
          label="Total Projects"
          value={projects.length}
          accent="brand"
          hint="Across all SSC types"
        />
        <KpiCard
          label="Total FTE"
          value={totalFTE}
          accent="teal"
          hint="Required headcount"
        />
        <KpiCard
          label="In Process"
          value={counts.inp}
          accent="success"
          hint={`${counts.cut} cut over · ${counts.hold} hold`}
        />
        <KpiCard
          label="Red RAG Projects"
          value={critical}
          accent="danger"
          hint="Need attention"
        />
      </div>

      {/* Charts Row */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Projects by SSC Type"
            subtitle={
              filter === "ALL"
                ? "Distribution across technical, commercial and IT shared services"
                : `Showing ${filter} projects only`
            }
          />
          <div className="space-y-4 p-5">
            {visibleSscTypes.map((k) => {
              const v = sscDist[k];
              return (
                <div key={k}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium">{k}</span>
                    <span className="text-muted-foreground">
                      {v} project{v !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gradient-hero"
                      style={{ width: `${(v / max) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader title="Status Mix" />
          <div className="grid grid-cols-2 gap-3 p-5 text-xs">
            {[
              ["Yet to Start", counts.yet, "bg-muted-foreground"],
              ["In Process", counts.inp, "bg-teal"],
              ["Hold", counts.hold, "bg-rag-amber"],
              ["Cut Over", counts.cut, "bg-rag-green"],
            ].map(([l, v, c]) => (
              <div
                key={l as string}
                className="rounded-lg border border-border p-3"
              >
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${c as string}`} />
                  <span className="text-muted-foreground">{l}</span>
                </div>
                <div className="mt-1 text-2xl font-bold">{v}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Active Projects — half width */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Active Projects"
            subtitle="Most recently updated"
            action={
              <div className="flex items-center gap-2">
                {/* Sort dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setDropdownOpen((o) => !o)}
                    className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
                  >
                    {SORT_LABELS[sort]}
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  </button>
                  {dropdownOpen && (
                    <div className="absolute right-0 mt-1 z-20 w-44 rounded-md border border-border bg-popover p-1 shadow-elevated">
                      {(Object.keys(SORT_LABELS) as SortOption[]).map((opt) => (
                        <button
                          key={opt}
                          onClick={() => {
                            setSort(opt);
                            setDropdownOpen(false);
                          }}
                          className={`block w-full rounded px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-muted ${sort === opt ? "font-semibold text-brand-deep" : ""}`}
                        >
                          {SORT_LABELS[opt]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <Link
                  to="/projects"
                  className="text-xs font-medium text-brand-deep hover:underline inline-flex items-center gap-1"
                >
                  View all <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            }
          />
          <div className="divide-y divide-border">
            {sortedProjects.slice(0, 6).length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-muted-foreground">
                No projects match this filter.
              </div>
            ) : (
              sortedProjects.slice(0, 6).map((p) => (
                <Link
                  key={p.id}
                  to="/projects/$id"
                  params={{ id: p.id }}
                  className="flex items-center gap-3 px-5 py-3 hover:bg-muted/40"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-soft text-xs font-bold text-brand-deep">
                    {p.sscType}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">
                      {p.serviceArea} · {p.jobPosition}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {p.unit} → SSC India · {p.requiredFTE} FTE
                    </div>
                  </div>
                  <RagBadge rag={p.rag} />
                  <StatusBadge status={p.overallStatus} />
                </Link>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
