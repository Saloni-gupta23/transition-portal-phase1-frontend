// components/IdleWarningDialog.tsx
import { Clock } from "lucide-react";
import { Button } from "@/components/ui-kit";

function formatRemaining(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function IdleWarningDialog({
  secondsLeft,
  onStay,
  onLogout,
}: {
  secondsLeft: number;
  onStay: () => void;
  onLogout: () => void;
}) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="idle-warning-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4"
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-elevated">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-rag-amber/15 p-2 text-rag-amber">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h2 id="idle-warning-title" className="text-base font-semibold">
              Are you still there?
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              You have been inactive for a while. For your security, you will be
              signed out in{" "}
              <span className="font-semibold tabular-nums text-foreground">
                {formatRemaining(secondsLeft)}
              </span>
              .
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onLogout}>
            Sign Out Now
          </Button>
          <Button size="sm" onClick={onStay} autoFocus>
            Stay Signed In
          </Button>
        </div>
      </div>
    </div>
  );
}
