import { Card, CardHeader } from "@/components/ui-kit";
import { cn } from "@/lib/utils";
import { DOIWorkPackageRow } from "@/components/doi/DOIWorkPackageRow";

interface WorkPackage {
  id: number;
  label: string;
  description: string;
}

interface DOIStageChecklistProps {
  workPackages: WorkPackage[];
  checked: Record<number, boolean>;
  editable: boolean;
  completionPct: number;
  checkedCount: number;
  totalItems: number;
  softColor: string;
  accentGradient: string;
  onToggle: (id: number) => void;
}

export function DOIStageChecklist({
  workPackages,
  checked,
  editable,
  completionPct,
  checkedCount,
  totalItems,
  softColor,
  accentGradient,
  onToggle,
}: DOIStageChecklistProps) {
  return (
    <Card>
      <CardHeader
        title="Work Package Checklist"
        subtitle={`${checkedCount} of ${totalItems} items completed · click to toggle`}
        action={
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
              completionPct === 100
                ? "border-rag-green/30 bg-rag-green/10 text-emerald-700 dark:text-emerald-400"
                : softColor
            )}
          >
            {completionPct === 100
              ? "✓ All Complete"
              : `${completionPct}% Done`}
          </span>
        }
      />

      <div className="space-y-2 p-5">
        {workPackages.map((wp, index) => (
          <DOIWorkPackageRow
            key={wp.id}
            label={wp.label}
            description={wp.description}
            index={index}
            checked={!!checked[wp.id]}
            onToggle={() => onToggle(wp.id)}
            editable={editable}
          />
        ))}
      </div>

      <div className="border-t border-border bg-surface px-5 py-3">
        <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
          <span>Stage completion</span>
          <span className="font-semibold">{completionPct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full bg-gradient-to-r transition-all duration-700",
              accentGradient
            )}
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>
    </Card>
  );
}
