//components/doi/DOIStageToast.tsx

import { useEffect } from "react";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface DOIStageToastProps {
  message: string;
  visible: boolean;
  onHide: () => void;
}

export function DOIStageToast({
  message,
  visible,
  onHide,
}: DOIStageToastProps) {
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(onHide, 3500);
    return () => clearTimeout(t);
  }, [visible, onHide]);

  return (
    <div
      className={cn(
        "fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border border-rag-green/30 bg-card px-5 py-4 shadow-elevated transition-all duration-300",
        visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rag-green/10">
        <CheckCircle2 className="h-4 w-4 text-rag-green" />
      </div>
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
}
