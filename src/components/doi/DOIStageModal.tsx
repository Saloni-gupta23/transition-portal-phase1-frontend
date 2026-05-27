// components/doi/DOIStageModal.tsx

import { useEffect } from "react";
import { X } from "lucide-react";
import type { ApiDOIStage } from "@/services/doiService";
import type { Project } from "@/data/mock";
import { DOIStageMatrix } from "@/components/doi/DOIStageMatrix";
import { DOI_STAGES } from "@/data/doiData";
import { cn } from "@/lib/utils";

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
  // Escape key + scroll lock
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

  if (!stageKey || !apiStage) return null;

  const stageDef = DOI_STAGES.find((s) => s.key === stageKey);

  return (
    // Full-screen backdrop — fade in/out
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 lg:p-8",
        "bg-black/50 backdrop-blur-sm",
        "transition-opacity duration-300 ease-in-out",
        open ? "opacity-100" : "opacity-0 pointer-events-none"
      )}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Modal panel — scale + fade */}
      <div
        className={cn(
          // Sizing: full width on mobile, capped on desktop, max height with scroll
          "relative w-full max-w-5xl max-h-[90vh]",
          "flex flex-col",
          // Card styling
          "overflow-hidden rounded-2xl border border-border bg-card shadow-2xl",
          // Smooth entry / exit
          "transition-all duration-300 ease-in-out",
          open
            ? "scale-100 opacity-100 translate-y-0"
            : "scale-95 opacity-0 translate-y-4"
        )}
      >
        {/* ── Header ─────────────────────────────────────────────────── */}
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

        {/* ── Scrollable body ─────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto overflow-x-auto p-5">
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
