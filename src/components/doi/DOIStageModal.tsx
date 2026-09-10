// components/doi/DOIStageModal.tsx
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import type { ApiDOIStage } from "@/services/doiService";
import { DOIStageMatrix } from "@/components/doi/DOIStageMatrix";
import { DOI_STAGES } from "@/data/doiData";
import { cn } from "@/lib/utils";

interface DOIStageModalProps {
  open: boolean;
  stageKey: string | null;
  apiStage?: ApiDOIStage;
  editable: boolean;
  onClose: () => void;
  onToggle: (seq: number, current: boolean) => Promise<void> | void;
  onUpdateStageDates: (start: string, end: string) => Promise<void>;
  onUpdateWorkflowDates: (
    seq: number,
    start: string,
    end: string,
  ) => Promise<void>;
  /** Submits the stage and advances the transition's current DOI. */
  onSubmitStage?: () => Promise<void>;
  /** Refreshes server state once a save or submit has landed. */
  onPersisted?: () => Promise<void> | void;
}

export function DOIStageModal({
  open,
  stageKey,
  apiStage,
  editable,
  onClose,
  onToggle,
  onUpdateStageDates,
  onUpdateWorkflowDates,
  onSubmitStage,
  onPersisted,
}: DOIStageModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Gated on the same condition as the render below. Keying it on `open` alone
  // locked page scroll whenever the stage key resolved to no stage — the modal
  // returned null and the page froze with nothing visible.
  const isVisible = open && !!stageKey && !!apiStage;

  useEffect(() => {
    if (!isVisible) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [isVisible, onClose]);

  if (!mounted || !isVisible || !stageKey || !apiStage) return null;

  const stageDef = DOI_STAGES.find((s) => s.key === stageKey);

  // Dynamically size modal width based on number of workflows
  // 3 fixed cols (DOI label, start, end) + N workflow cols
  const workflowCount = apiStage.workflows.length;
  // Cap modal max-width: wider for more workflows, but never beyond viewport
  const modalMaxWidth =
    workflowCount <= 1
      ? "max-w-2xl"
      : workflowCount <= 3
        ? "max-w-4xl"
        : workflowCount <= 5
          ? "max-w-6xl"
          : "max-w-[95vw]";

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm",
          "transition-opacity duration-300 ease-in-out",
          open
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        )}
      />

      {/* Modal panel */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "fixed inset-0 z-50 flex items-center justify-center",
          "p-4 sm:p-6",
          open ? "pointer-events-auto" : "pointer-events-none",
        )}
      >
        <div
          className={cn(
            "relative w-full",
            modalMaxWidth,
            "max-h-[88vh]",
            "flex flex-col",
            "overflow-hidden rounded-2xl border border-border bg-card shadow-2xl",
            "transition-all duration-300 ease-in-out",
            open
              ? "opacity-100 scale-100 translate-y-0"
              : "opacity-0 scale-95 translate-y-4",
          )}
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-foreground">
                DOI {stageDef?.stage}: {stageDef?.title}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Update stage dates, workflow dates and completion below.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="ml-4 shrink-0 rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable body — both axes */}
          <div className="flex-1 overflow-auto p-5">
            <DOIStageMatrix
              stageKey={stageKey}
              apiStage={apiStage}
              editable={editable}
              onToggle={onToggle}
              onUpdateStageDates={onUpdateStageDates}
              onUpdateWorkflowDates={onUpdateWorkflowDates}
              onSubmitStage={onSubmitStage}
              onPersisted={onPersisted}
            />
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
