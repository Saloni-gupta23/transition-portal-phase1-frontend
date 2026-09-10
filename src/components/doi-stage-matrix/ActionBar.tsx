// components/doi/doi-stage-matrix/ActionBar.tsx

import { Save, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui-kit";
import { cn } from "@/lib/utils";

interface ActionBarProps {
  saving: boolean;
  completing: boolean;
  savedAnim: boolean;
  canMarkComplete: boolean;
  /** Stage is already submitted — the API rejects a second submit. */
  isSubmitted?: boolean;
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
  isSubmitted = false,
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
        ) : isSubmitted ? (
          <span className="flex items-center gap-1.5 text-sm font-medium text-rag-green">
            <CheckCircle2 className="h-4 w-4" /> Stage submitted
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

        {/* Mark Complete — saves, then submits the stage and advances the DOI.
            Locked until every workflow is fully filled in and checked, and
            again once the stage has been submitted (the API refuses a second
            submit). */}
        <Button
          size="sm"
          onClick={onMarkComplete}
          disabled={
            !canMarkComplete || saving || completing || blocked || isSubmitted
          }
          className={cn(
            (!canMarkComplete || blocked || isSubmitted) &&
              "opacity-50 cursor-not-allowed",
          )}
          title={
            isSubmitted
              ? "This stage has already been submitted"
              : blocked
                ? error
                : !canMarkComplete
                  ? "Every workflow needs a start date, end date, and must be checked"
                  : "Save, submit this stage, and move the transition to the next DOI"
          }
        >
          {completing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />{" "}
              {isSubmitted ? "Submitted" : "Mark Complete"}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
