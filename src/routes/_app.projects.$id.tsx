import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Download, Edit3, Share2 } from "lucide-react";
import { PROJECTS, USERS } from "@/data/mock";
import { Button, Card, CardHeader, StatusDot } from "@/components/ui-kit";
import { DOIPanel } from "@/components/DOIPanel";
import { UpdateProjectPanel } from "@/components/UpdateProjectPanel";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/projects/$id")({
  component: ProjectDetail,
});

function ProjectDetail() {
  const { id } = useParams({ from: "/_app/projects/$id" });
  const [updateOpen, setUpdateOpen] = useState(false);

  const project = PROJECTS.find((p) => p.id === id);

  if (!project) {
    return (
      <div className="rounded-xl border border-border bg-card p-12 text-center">
        <h2 className="text-lg font-semibold">Project not found</h2>
        <Link
          to="/projects"
          className="mt-3 inline-flex items-center gap-1 text-sm text-brand-deep hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to projects
        </Link>
      </div>
    );
  }

  const owner = USERS.find((u) => u.id === project.ownerId);
  const support = USERS.find((u) => u.id === project.supportId);

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> All Projects
            </Link>
            <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
              {project.serviceArea}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {project.id} · {project.jobPosition} · {project.unit} → SSC India
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Share2 className="h-4 w-4" /> Share
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" /> Export
            </Button>
            <Button size="sm" onClick={() => setUpdateOpen(true)}>
              <Edit3 className="h-4 w-4" /> Update
            </Button>
          </div>
        </div>

        <Card>
          <div className="overflow-x-auto">
            <div className="min-w-[1520px]">
              <div
                className="grid gap-px overflow-hidden rounded-xl bg-border"
                style={{
                  gridTemplateColumns:
                    "72px 110px 130px 180px 170px 150px 150px 110px 200px 150px 150px 130px",
                }}
              >
                {[
                  ["S. No", "1"],
                  ["Unit", project.unit],
                  ["Vertical", project.vertical],
                  ["Service Area", project.serviceArea],
                  ["Job position", project.jobPosition],
                  ["Responsible TSSC", project.responsibleSSC],
                  ["Responsible HQ", project.responsibleHQ],
                  ["Required FTE", String(project.requiredFTE)],
                  ["New capacity / relocation from HQ", project.capacityType],
                  ["Planned Start at SSC", project.plannedStart],
                  [
                    "End date of SSC",
                    project.hypercareEnd || project.cutoverDate,
                  ],
                  ["Status", project.overallStatus],
                ].map(([label, value]) => (
                  <div key={label} className="bg-card p-4">
                    <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {label}
                    </div>
                    <div className="mt-1 text-sm font-semibold break-words">
                      {value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <DOIPanel project={project} />

        <div className="grid gap-4 lg:grid-cols-3">
          <NarrativeCard
            title="Results since last update"
            items={project.results}
            accent="bg-rag-green"
          />
          <NarrativeCard
            title="Next steps until next update"
            items={project.nextSteps}
            accent="bg-teal"
          />
          <NarrativeCard
            title="Critical open points & decisions"
            items={
              project.criticalPoints.length
                ? project.criticalPoints
                : ["No critical points"]
            }
            accent="bg-rag-red"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="Team" />
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              <Person
                label="Transition Owner"
                name={owner?.name ?? ""}
                initials={owner?.initials ?? ""}
              />
              <Person
                label="Transition Support"
                name={support?.name ?? ""}
                initials={support?.initials ?? ""}
              />
            </div>
          </Card>
          <Card>
            <CardHeader title="Key Dates" />
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              <DateBox
                label="Planned Start at SSC"
                date={project.plannedStart}
              />
              <DateBox label="Cutover" date={project.cutoverDate} />
              <DateBox label="Hypercare Start" date={project.hypercareStart} />
              <DateBox label="Hypercare End" date={project.hypercareEnd} />
            </div>
          </Card>
        </div>
      </div>

      <UpdateProjectPanel
        project={project}
        open={updateOpen}
        onClose={() => setUpdateOpen(false)}
      />
    </>
  );
}

function NarrativeCard({
  title,
  items,
  accent,
}: {
  title: string;
  items: string[];
  accent: string;
}) {
  return (
    <Card>
      <div className="flex items-center gap-2 border-b border-border px-5 py-4">
        <span className={cn("h-2.5 w-2.5 rounded-full", accent)} />
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      <div className="space-y-3 p-5">
        {items.map((item, i) => (
          <div key={i} className="flex gap-3 text-sm text-foreground/90">
            <StatusDot status="milestone" />
            <p>{item}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Person({
  label,
  name,
  initials,
}: {
  label: string;
  name: string;
  initials: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-hero text-xs font-semibold text-brand-foreground">
          {initials}
        </div>
        <div className="font-semibold">{name}</div>
      </div>
    </div>
  );
}

function DateBox({ label, date }: { label: string; date: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-2 text-sm font-semibold">{date}</div>
    </div>
  );
}
