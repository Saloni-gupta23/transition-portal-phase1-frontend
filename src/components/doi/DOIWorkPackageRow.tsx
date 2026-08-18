//components/doi/DOIWorkPackageRow.tsx

import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface DOIWorkPackageRowProps {
  label: string;
  description: string;
  index: number;
  checked: boolean;
  onToggle: () => void;
  editable: boolean;
}

export function DOIWorkPackageRow({
  label,
  description,
  index,
  checked,
  onToggle,
  editable,
}: DOIWorkPackageRowProps) {
  return (
    <div
      onClick={editable ? onToggle : undefined}
      className={cn(
        "group flex items-start gap-4 rounded-lg border px-5 py-4 transition-all duration-150",
        editable ? "cursor-pointer" : "cursor-default",
        checked
          ? "border-rag-green/30 bg-rag-green/5"
          : "border-border bg-card hover:border-brand/20 hover:bg-muted/30",
      )}
    >
      <div
        className={cn(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-all duration-150",
          checked
            ? "border-rag-green bg-rag-green text-white"
            : "border-border bg-card",
        )}
      >
        {checked && (
          <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none">
            <path
              d="M2 6l3 3 5-5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      <div
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors",
          checked
            ? "bg-rag-green/20 text-emerald-700 dark:text-emerald-400"
            : "bg-muted text-muted-foreground",
        )}
      >
        {index + 1}
      </div>

      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "text-sm font-semibold leading-tight transition-colors",
            checked
              ? "text-muted-foreground line-through decoration-rag-green/50"
              : "text-foreground",
          )}
        >
          {label}
        </div>
        <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {description}
        </div>
      </div>

      {checked && (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-rag-green" />
      )}
    </div>
  );
}
