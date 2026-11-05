// components/update-transition/GanttPreviewDialog.tsx
// "View Gantt chart" on the update page. Read-only on purpose: it opens over a
// form with unsaved edits, and changing DOI status here as well would leave the
// two disagreeing about what the Update button should save. Shows the saved
// state, reloaded every time it opens.

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DOIGantt } from "@/components/doi-gantt/DOIGantt";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import { transitionService } from "@/services/transitionService";

interface GanttPreviewDialogProps {
  transitionId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type LoadState =
  | { kind: "loading" }
  | {
      kind: "ready";
      code: string;
      currentDOI: number;
      stages: ApiDOIStage[];
    }
  | { kind: "error"; message: string };

export function GanttPreviewDialog({
  transitionId,
  open,
  onOpenChange,
}: GanttPreviewDialogProps) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setState({ kind: "loading" });
    Promise.all([
      transitionService.getOne(transitionId),
      doiService.getAllStages(transitionId),
    ])
      .then(([t, stages]) => {
        if (cancelled) return;
        setState({
          kind: "ready",
          code: t.transition_code,
          currentDOI: t.current_doi ?? 1,
          stages,
        });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setState({
          kind: "error",
          message: e instanceof Error ? e.message : "Failed to load.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [open, transitionId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-6xl overflow-y-auto rounded-2xl bg-card">
        <DialogHeader>
          <DialogTitle>
            Gantt chart
            {state.kind === "ready" && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {state.code}
              </span>
            )}
          </DialogTitle>
          <DialogDescription>
            Last saved state. Changes on this page show here after you click
            Update.
          </DialogDescription>
        </DialogHeader>

        {state.kind === "loading" && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
          </div>
        )}
        {state.kind === "error" && (
          <div className="rounded-lg border border-rag-red/30 bg-rag-red/5 px-4 py-3 text-sm text-rag-red">
            {state.message}
          </div>
        )}
        {state.kind === "ready" && (
          <DOIGantt
            project={{ id: transitionId, currentDOI: state.currentDOI }}
            doiStages={state.stages}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
