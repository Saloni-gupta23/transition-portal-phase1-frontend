//components/ExportButton.tsx
// "Export Excel" on a project page: one transition as .xlsx, built on the
// server. The dashboard's list export lives in ProjectsToolbar.

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import {
  transitionService,
  type ApiTransition,
} from "@/services/transitionService";
import { errorMessage } from "@/lib/utils";

interface ExportButtonProps {
  singleTransition: ApiTransition;
  variant?: "dashboard" | "project";
}

export function ExportButton({
  singleTransition,
  variant = "project",
}: ExportButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      await transitionService.exportOne(singleTransition.id);
    } catch (e) {
      console.error("Export failed", e);
      alert(errorMessage(e, "Export failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      className={
        variant === "project"
          ? "inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          : "inline-flex items-center gap-2 h-11 rounded-2xl border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      }
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4" />
      )}
      {loading ? "Exporting…" : "Export Excel"}
    </button>
  );
}
