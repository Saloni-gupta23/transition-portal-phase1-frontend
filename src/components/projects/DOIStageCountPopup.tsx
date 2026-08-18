import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatusCounts {
  green: number;
  amber: number;
  red: number;
  notStarted: number;
  total: number;
}

interface DOIStageCountPopupProps {
  stageLabel: string; // e.g. "DOI-1"
  stageTitle: string; // e.g. "Strategic Planning"
  counts: StatusCounts;
  /** Position of the trigger button (from getBoundingClientRect) */
  anchorRect: DOMRect;
  onClose: () => void;
}

const DOT_CONFIGS = [
  {
    key: "green" as const,
    label: "On track",
    bg: "#96be0d",
    border: "#7fa50b",
    text: "text-emerald-700",
    pill: "bg-rag-green/10 border-rag-green/30",
  },
  {
    key: "amber" as const,
    label: "Under risk",
    bg: "#f3af12",
    border: "#e29f0c",
    text: "text-yellow-700",
    pill: "bg-rag-amber/10 border-rag-amber/30",
  },
  {
    key: "red" as const,
    label: "Not achievable",
    bg: "#ef4444",
    border: "#dc2626",
    text: "text-red-600",
    pill: "bg-red-50 border-red-200",
  },
  {
    key: "notStarted" as const,
    label: "Not started",
    bg: "black",
    border: "#ffffff",
    text: "text-muted-foreground",
    pill: "bg-muted border-border",
  },
] as const;

export function DOIStageCountPopup({
  stageLabel,
  stageTitle,
  counts,
  anchorRect,
  onClose,
}: DOIStageCountPopupProps) {
  const popupRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    // Slight delay so the button click that opened it doesn't immediately close it
    const t = setTimeout(
      () => document.addEventListener("mousedown", handler),
      50,
    );
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", handler);
    };
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  // Position: centre the popup above the anchor button
  const popupWidth = 260;
  const left = Math.max(
    8,
    Math.min(
      anchorRect.left + anchorRect.width / 2 - popupWidth / 2,
      window.innerWidth - popupWidth - 8,
    ),
  );
  // Place above the header row
  const top = anchorRect.bottom + 8;

  return createPortal(
    <div
      ref={popupRef}
      style={{
        position: "fixed",
        top,
        left,
        width: popupWidth,
        zIndex: 9999,
      }}
      className="animate-fade-in"
    >
      {/* Cloud tail — pointing up toward the button */}
      <div
        style={{
          position: "absolute",
          top: -6,
          left: "50%",
          transform: "translateX(-50%)",
          width: 0,
          height: 0,
          borderLeft: "7px solid transparent",
          borderRight: "7px solid transparent",
          borderBottom: "7px solid var(--color-border)",
          zIndex: 1,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: -5,
          left: "50%",
          transform: "translateX(-50%)",
          width: 0,
          height: 0,
          borderLeft: "6px solid transparent",
          borderRight: "6px solid transparent",
          borderBottom: "6px solid var(--color-card)",
          zIndex: 2,
        }}
      />

      {/* Card */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_32px_rgba(0,0,0,0.14),0_2px_8px_rgba(0,0,0,0.08)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-[#0a7c86] px-4 py-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/70">
              {stageLabel}
            </div>
            <div className="text-sm font-semibold text-white leading-tight">
              {stageTitle}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/20 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Counts */}
        <div className="p-3 space-y-2">
          {DOT_CONFIGS.map((cfg) => {
            const count = counts[cfg.key];
            const pct =
              counts.total > 0 ? Math.round((count / counts.total) * 100) : 0;
            return (
              <div
                key={cfg.key}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors",
                  cfg.pill,
                )}
              >
                {/* Status dot */}
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: cfg.bg,
                    border: `2px solid ${cfg.border}`,
                    boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
                  }}
                />
                {/* Label */}
                <span
                  className={cn("flex-1 text-[11px] font-medium", cfg.text)}
                >
                  {cfg.label}
                </span>
                {/* Mini bar */}
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-black/5">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: cfg.bg,
                      }}
                    />
                  </div>
                  {/* Count badge */}
                  <span
                    className={cn(
                      "flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums",
                      count > 0
                        ? `text-white`
                        : "bg-black/5 text-muted-foreground",
                    )}
                    style={count > 0 ? { backgroundColor: cfg.bg } : undefined}
                  >
                    {count}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer — total */}
        <div className="border-t border-border bg-surface px-4 py-2.5 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Total transitions
          </span>
          <span className="text-sm font-bold text-foreground tabular-nums">
            {counts.total}
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
