//components/doi/DOINarrativeField.tsx

import { cn } from "@/lib/utils";

interface DOINarrativeFieldProps {
  icon: React.ReactNode;
  title: string;
  accent: "success" | "brand" | "danger";
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function DOINarrativeField({
  icon,
  title,
  accent,
  value,
  onChange,
  disabled,
  placeholder,
}: DOINarrativeFieldProps) {
  const topColors = {
    success: "bg-rag-green",
    brand: "bg-brand",
    danger: "bg-rag-red",
  };

  const iconColors = {
    success: "text-rag-green",
    brand: "text-brand-deep",
    danger: "text-rag-red",
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <div className={`h-1 w-full ${topColors[accent]}`} />
      <div className="px-4 py-4">
        <div
          className={cn(
            "mb-3 flex items-center gap-2 text-sm font-semibold",
            iconColors[accent],
          )}
        >
          {icon}
          {title}
        </div>

        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          rows={4}
          className="w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30 disabled:cursor-default disabled:opacity-70"
        />

        {value && (
          <div className="mt-3 space-y-1.5">
            {value
              .split("\n")
              .filter((l) => l.trim())
              .map((line, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-xs text-muted-foreground"
                >
                  <span
                    className={cn(
                      "mt-1 h-1.5 w-1.5 shrink-0 rounded-full",
                      topColors[accent],
                    )}
                  />
                  {line.trim()}
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
