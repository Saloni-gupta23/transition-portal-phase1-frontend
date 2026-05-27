// components/update-project-panel/NarrativeSection.tsx

import { cn } from "@/lib/utils";
import { Section } from "./primitives";
import type { EditState } from "./types";

// ── NarrativeTextarea ────────────────────────────────────────────────────────

interface NarrativeTextareaProps {
  label: string;
  accent: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}

function NarrativeTextarea({
  label,
  accent,
  value,
  onChange,
  placeholder,
}: NarrativeTextareaProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className={cn("h-0.5 w-full", accent)} />
      <div className="px-3 py-2">
        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
          {label}
        </label>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className="w-full resize-none rounded-md border border-border bg-card px-3 py-2 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/30"
        />
      </div>
    </div>
  );
}

// ── NarrativeSection ─────────────────────────────────────────────────────────

interface NarrativeSectionProps {
  form: EditState;
  set: <K extends keyof EditState>(key: K, val: EditState[K]) => void;
}

export function NarrativeSection({ form, set }: NarrativeSectionProps) {
  return (
    <Section title="Narrative Update">
      <div className="space-y-3">
        <NarrativeTextarea
          label="Results since last update"
          accent="bg-rag-green"
          value={form.results}
          onChange={(v) => set("results", v)}
          placeholder="One result per line"
        />
        <NarrativeTextarea
          label="Next steps until next update"
          accent="bg-brand"
          value={form.nextSteps}
          onChange={(v) => set("nextSteps", v)}
          placeholder="One action item per line"
        />
        <NarrativeTextarea
          label="Critical open points & decisions"
          accent="bg-rag-red"
          value={form.criticalPoints}
          onChange={(v) => set("criticalPoints", v)}
          placeholder="One critical point per line"
        />
      </div>
    </Section>
  );
}
