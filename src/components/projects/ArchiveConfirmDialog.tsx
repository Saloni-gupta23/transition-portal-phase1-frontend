// components/projects/ArchiveConfirmDialog.tsx

import { Archive, Loader2 } from "lucide-react";
import { Button } from "@/components/ui-kit";

interface ArchiveConfirmDialogProps {
  target: { id: string; name: string } | null;
  archiving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ArchiveConfirmDialog({
  target,
  archiving,
  onConfirm,
  onCancel,
}: ArchiveConfirmDialogProps) {
  if (!target) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl">
        <div className="p-6">
          {/* Icon + title */}
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rag-amber/10">
              <Archive className="h-5 w-5 text-rag-amber" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Archive Transition
              </h3>
              <p className="text-xs text-muted-foreground">
                Data is preserved — you can export it anytime.
              </p>
            </div>
          </div>

          <p className="mb-6 text-sm text-foreground">
            Are you sure you want to archive{" "}
            <span className="font-semibold">"{target.name}"</span>? It will be
            hidden from the dashboard but all data remains in the database.
          </p>

          <div className="flex items-center justify-end gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onCancel}
              disabled={archiving}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={onConfirm}
              disabled={archiving}
            >
              {archiving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Archiving…
                </>
              ) : (
                <>
                  <Archive className="h-4 w-4" /> Yes, Archive
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
