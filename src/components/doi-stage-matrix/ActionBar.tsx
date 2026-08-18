// components/doi/doi-stage-matrix/ActionBar.tsx

import { Save, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui-kit";
import { cn } from "@/lib/utils";

interface ActionBarProps {
  saving: boolean;
  completing: boolean;
  savedAnim: boolean;
  canMarkComplete: boolean;
  /** Blocks both buttons and is shown in place of the hint. */
  error?: string;
  onSave: () => void;
  onMarkComplete: () => void;
}

export function ActionBar({
  saving,
  completing,
  savedAnim,
  canMarkComplete,
  error,
  onSave,
  onMarkComplete,
}: ActionBarProps) {
  const blocked = !!error;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 shadow-card",
        blocked ? "border-rag-red/40" : "border-border",
      )}
    >
      {/* Left: feedback */}
      <div className="flex items-center gap-2">
        {error ? (
          <span className="flex items-start gap-1.5 text-xs font-medium text-rag-red">
            <AlertCircle className="mt-px h-4 w-4 shrink-0" /> {error}
          </span>
        ) : savedAnim ? (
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
          disabled={saving || completing || blocked}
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
          disabled={!canMarkComplete || saving || completing || blocked}
          className={cn(
            (!canMarkComplete || blocked) && "opacity-50 cursor-not-allowed",
          )}
          title={
            blocked
              ? error
              : !canMarkComplete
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
