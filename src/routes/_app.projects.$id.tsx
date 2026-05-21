// routes/_app.projects.$id.tsx
import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Download, Edit3, Share2 } from "lucide-react";
import { PROJECTS, USERS } from "@/data/mock";
import {
  Button,
  Card,
  CardHeader,
  RagBadge,
  StatusBadge,
  StatusDot,
} from "@/components/ui-kit";
import { DOIPanel } from "@/components/DOIPanel";
import { UpdateProjectPanel } from "@/components/UpdateProjectPanel";
import { NarrativeEditor } from "@/components/NarrativeEditor";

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
    <div className="space-y-6 animate-fade-in">
      {/* Back + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> All Projects
        </Link>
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

      {/* Header info card */}
      <Card>
        <div className="grid gap-px overflow-hidden rounded-t-xl bg-border md:grid-cols-6">
          {[
            ["Unit", project.unit],
            ["Vertical", project.vertical],
            ["Service Area", project.serviceArea],
            ["Job Position", project.jobPosition],
            ["Capacity Type", project.capacityType],
            ["Total FTE", String(project.requiredFTE)],
          ].map(([l, v]) => (
            <div key={l} className="bg-card p-4">
              <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {l}
              </div>
              <div className="mt-1 text-sm font-semibold">{v}</div>
            </div>
          ))}
        </div>
        <div className="grid gap-px bg-border md:grid-cols-4">
          <div className="bg-card p-4">
            <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Overall Status
            </div>
            <div className="mt-1.5">
              <StatusBadge status={project.overallStatus} />
            </div>
          </div>
          <div className="bg-card p-4">
            <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              RAG
            </div>
            <div className="mt-1.5">
              <RagBadge rag={project.rag} />
            </div>
          </div>
          <div className="bg-card p-4">
            <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Responsible SSC
            </div>
            <div className="mt-1 text-sm font-semibold">
              {project.responsibleSSC}
            </div>
          </div>
          <div className="bg-card p-4 rounded-br-xl">
            <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Responsible HQ
            </div>
            <div className="mt-1 text-sm font-semibold">
              {project.responsibleHQ}
            </div>
          </div>
        </div>
      </Card>

      {/* DOI Panel */}
      <DOIPanel project={project} />

      {/* Narrative editors — replaces static narrative cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        <NarrativeEditor
          projectId={project.id}
          field="results"
          title="Results since last update"
          accent="bg-rag-green"
        />
        <NarrativeEditor
          projectId={project.id}
          field="nextSteps"
          title="Next steps until next update"
          accent="bg-brand"
        />
        <NarrativeEditor
          projectId={project.id}
          field="criticalPoints"
          title="Critical open points & decisions"
          accent="bg-rag-red"
        />
      </div>

      {/* Update slide-over */}
      <UpdateProjectPanel
        project={project}
        open={updateOpen}
        onClose={() => setUpdateOpen(false)}
      />
    </div>
  );
}
