// components/UpdateProjectPanel.tsx

import { createPortal } from "react-dom";
import { X, Save, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui-kit";
import { cn } from "@/lib/utils";
import { useUpdatePanel } from "./useUpdatePanel";
import { StatusSection } from "./StatusSection";
import { DOIWorkflowsSection } from "./DOIWorkflowsSection";
import { NarrativeSection } from "./NarrativeSection";
import type { UpdateProjectPanelProps } from "./types";

export function UpdateProjectPanel(props: UpdateProjectPanelProps) {
  const { project, open, onClose } = props;

  const {
    mounted,
    saving,
    saved,
    error,
    doiStages,
    togglingWf,
    form,
    set,
    handleSave,
    handleToggleWorkflow,
  } = useUpdatePanel(props);

  if (!mounted) return null;

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300",
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        )}
      />

      {/* Slide-in panel */}
      <aside
        role="dialog"
        aria-modal="true"
        className={cn(
          "fixed bottom-0 right-0 top-0 z-50 w-full sm:w-[520px]",
          "flex flex-col bg-card shadow-2xl",
          "transition-transform duration-300 ease-in-out",
          open ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold sm:text-base">
              Update Project
            </h2>
            <p className="text-xs text-muted-foreground">
              {project.id} · {project.serviceArea}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <StatusSection form={form} set={set} />
          <DOIWorkflowsSection
            doiStages={doiStages}
            togglingWf={togglingWf}
            onToggle={handleToggleWorkflow}
          />
          <NarrativeSection form={form} set={set} />
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-border px-5 py-4">
          {error && <p className="mb-2 text-xs text-rag-red">{error}</p>}
          <div className="flex items-center justify-between gap-2">
            {saved ? (
              <span className="flex animate-fade-in items-center gap-1.5 text-sm font-medium text-rag-green">
                <CheckCircle2 className="h-4 w-4" /> Saved!
              </span>
            ) : (
              <span className="hidden text-xs text-muted-foreground sm:block">
                Changes saved directly to the database.
              </span>
            )}
            <div className="ml-auto flex gap-2">
              <Button variant="ghost" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </div>
        </div>
      </aside>
    </>,
    document.body
  );
}
