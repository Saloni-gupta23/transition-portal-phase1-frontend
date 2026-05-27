// components/update-project-panel/DOIWorkflowsSection.tsx

import { cn } from "@/lib/utils";
import { DOI_STAGES } from "@/data/doiData";
import type { ApiDOIStage } from "@/services/doiService";
import { Section } from "./primitives";

interface DOIWorkflowsSectionProps {
  doiStages: ApiDOIStage[];
  togglingWf: string | null;
  onToggle: (
    stageKey: string,
    workflowSeq: number,
    currentValue: boolean
  ) => void;
}

export function DOIWorkflowsSection({
  doiStages,
  togglingWf,
  onToggle,
}: DOIWorkflowsSectionProps) {
  return (
    <Section title="DOI Workflows">
      <p className="mb-3 text-xs text-muted-foreground">
        Toggle workflow completion for each DOI stage.
      </p>
      <div className="space-y-4">
        {DOI_STAGES.map((stageDef) => {
          const apiStage = doiStages.find((s) => s.stage_key === stageDef.key);
          const workflows = apiStage?.workflows ?? [];
          const done = workflows.filter((w) => w.is_completed).length;

          return (
            <div
              key={stageDef.key}
              className="overflow-hidden rounded-xl border border-border"
            >
              {/* Stage header */}
              <div className="flex items-center justify-between bg-surface px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    DOI {stageDef.stage}
                  </span>
                  <span className="text-[11px] font-semibold text-foreground">
                    {stageDef.title}
                  </span>
                </div>
                <span className="text-[10px] font-medium text-muted-foreground">
                  {done}/{workflows.length} complete
                </span>
              </div>

              {/* Workflow list */}
              {workflows.length === 0 ? (
                <div className="px-4 py-3 text-xs text-muted-foreground">
                  No workflows loaded.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {workflows.map((wf) => {
                    const key = `${stageDef.key}-${wf.workflow_seq}`;
                    return (
                      <label
                        key={wf.workflow_seq}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors",
                          wf.is_completed
                            ? "bg-rag-green/5"
                            : "hover:bg-muted/30"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={wf.is_completed}
                          disabled={togglingWf === key}
                          onChange={() =>
                            onToggle(
                              stageDef.key,
                              wf.workflow_seq,
                              wf.is_completed
                            )
                          }
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-border text-brand"
                        />
                        <span
                          className={cn(
                            "text-xs leading-relaxed",
                            wf.is_completed
                              ? "text-muted-foreground line-through"
                              : "text-foreground"
                          )}
                        >
                          {wf.workflow_label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Section>
  );
}
