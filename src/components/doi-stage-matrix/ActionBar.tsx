// components/doi/doi-stage-matrix/ActionBar.tsx

import { Save, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui-kit";
import { cn } from "@/lib/utils";

interface ActionBarProps {
  saving: boolean;
  completing: boolean;
  savedAnim: boolean;
  canMarkComplete: boolean;
  onSave: () => void;
  onMarkComplete: () => void;
}

export function ActionBar({
  saving,
  completing,
  savedAnim,
  canMarkComplete,
  onSave,
  onMarkComplete,
}: ActionBarProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-card">
      {/* Left: feedback */}
      <div className="flex items-center gap-2">
        {savedAnim ? (
          <span className="flex animate-fade-in items-center gap-1.5 text-sm font-medium text-rag-green">
            <CheckCircle2 className="h-4 w-4" /> Saved!
          </span>
        ) : (
          <p className="text-xs text-muted-foreground">
            Changes are held locally until you save.
          </p>
        )}
      </div>

      {/* Right: action buttons */}
      <div className="flex items-center gap-2">
        {/* Save Draft — always enabled */}
        <Button
          variant="outline"
          size="sm"
          onClick={onSave}
          disabled={saving || completing}
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Saving…
            </>
          ) : (
            <>
              <Save className="h-4 w-4" /> Save Draft
            </>
          )}
        </Button>

        {/* Mark Complete — locked until all workflows fully filled + checked */}
        <Button
          size="sm"
          onClick={onMarkComplete}
          disabled={!canMarkComplete || saving || completing}
          className={cn(!canMarkComplete && "opacity-50 cursor-not-allowed")}
          title={
            !canMarkComplete
              ? "Every workflow needs a start date, end date, and must be checked"
              : "Save and mark this stage as complete"
          }
        >
          {completing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Saving…
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" /> Mark Complete
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
