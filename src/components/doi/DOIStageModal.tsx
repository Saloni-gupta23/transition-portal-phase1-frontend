// components/doi/DOIStageModal.tsx
//
// Uses createPortal so the modal always renders at the root of <body>,
// meaning it's always perfectly centered in the viewport regardless of
// scroll position or which container it's mounted inside.

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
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
  const [mounted, setMounted] = useState(false);

  // Portal mount guard
  useEffect(() => {
    setMounted(true);
  }, []);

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

  if (!mounted) return null;
  if (!stageKey || !apiStage) return null;

  const stageDef = DOI_STAGES.find((s) => s.key === stageKey);

  return createPortal(
    <>
      {/* ── Backdrop — fixed to viewport, fade in/out ─────────────── */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm",
          "transition-opacity duration-300 ease-in-out",
          open
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        )}
      />

      {/* ── Modal panel — always centered in viewport ─────────────── */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          // Fixed to viewport, flex-centered
          "fixed inset-0 z-50 flex items-center justify-center",
          "p-4 sm:p-6 lg:p-8",
          // Pointer events only when open
          open ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        <div
          className={cn(
            // Sizing
            "relative w-full max-w-5xl max-h-[88vh]",
            "flex flex-col",
            // Card
            "overflow-hidden rounded-2xl border border-border bg-card shadow-2xl",
            // Smooth entry / exit — scale + fade + slight drop
            "transition-all duration-300 ease-in-out",
            open
              ? "opacity-100 scale-100 translate-y-0"
              : "opacity-0 scale-95 translate-y-4"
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

          {/* Scrollable body */}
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
    </>,
    document.body
  );
}
