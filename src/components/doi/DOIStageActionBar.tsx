//components/doi/DOIStageActionBar.tsx

import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CheckCircle2, Flag, Save } from "lucide-react";
import { Button } from "@/components/ui-kit";

interface DOIStageActionBarProps {
  id: string;
  prevRoute: string | null;
  nextRoute: string | null;
  editable: boolean;
  saved: boolean;
  saveAnim: boolean;
  onSave: () => void;
  onSubmit: () => void;
}

export function DOIStageActionBar({
  id,
  prevRoute,
  nextRoute,
  editable,
  saved,
  saveAnim,
  onSave,
  onSubmit,
}: DOIStageActionBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3 shadow-card">
      <div className="flex items-center gap-2">
        <Link to="/projects/$id" params={{ id }}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" /> Project
          </Button>
        </Link>

        {prevRoute && (
          <Link to="/projects/$id/doi/$stage" params={{ id, stage: prevRoute }}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" /> Prev Stage
            </Button>
          </Link>
        )}
      </div>

      <div className="flex items-center gap-2">
        {saved && (
          <span className="flex items-center gap-1 text-xs text-rag-green animate-fade-in">
            <CheckCircle2 className="h-3.5 w-3.5" /> Saved
          </span>
        )}

        {editable && (
          <Button
            variant="outline"
            size="sm"
            onClick={onSave}
            className={saveAnim ? "border-rag-green text-rag-green" : ""}
          >
            <Save className="h-4 w-4" />
            {saveAnim ? "Saved!" : "Save Draft"}
          </Button>
        )}

        {editable && (
          <Button size="sm" onClick={onSubmit}>
            {nextRoute ? (
              <>
                Submit &amp; Continue <ArrowRight className="h-4 w-4" />
              </>
            ) : (
              <>
                Complete DOI <Flag className="h-4 w-4" />
              </>
            )}
          </Button>
        )}

        {!editable && nextRoute && (
          <Link to="/projects/$id/doi/$stage" params={{ id, stage: nextRoute }}>
            <Button size="sm" variant="outline">
              Next Stage <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}
