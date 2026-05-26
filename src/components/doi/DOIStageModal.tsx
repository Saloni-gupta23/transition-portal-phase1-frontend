import { useEffect } from "react";
import { X } from "lucide-react";
import type { ApiDOIStage } from "@/services/doiService";
import type { Project } from "@/data/mock";
import { DOIStageMatrix } from "@/components/doi/DOIStageMatrix";
import { DOI_STAGES } from "@/data/doiData";

interface DOIStageModalProps {
  open: boolean;
  project: Project;
  stageKey: string | null;
  apiStage?: ApiDOIStage;
  editable: boolean;
  onClose: () => void;
  onToggle: (seq: number, current: boolean) => void;
  onUpdateStageDates: (start: string, end: string) => Promise<void>;
  onUpdateWorkflowDates: (
    seq: number,
    start: string,
    end: string
  ) => Promise<void>;
}

export function DOIStageModal({
  open,
  project,
  stageKey,
  apiStage,
  editable,
  onClose,
  onToggle,
  onUpdateStageDates,
  onUpdateWorkflowDates,
}: DOIStageModalProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open || !stageKey || !apiStage) return null;

  const stageDef = DOI_STAGES.find((s) => s.key === stageKey);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 py-6">
      <div className="flex max-h-[90vh] w-full max-w-[1400px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              DOI {stageDef?.stage}: {stageDef?.title}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Update stage dates, workflow dates, and completion in one place.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close stage editor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-5">
          <DOIStageMatrix
            project={project}
            stageKey={stageKey}
            apiStage={apiStage}
            editable={editable}
            onToggle={onToggle}
            onUpdateStageDates={onUpdateStageDates}
            onUpdateWorkflowDates={onUpdateWorkflowDates}
          />
        </div>
      </div>
    </div>
  );
}
