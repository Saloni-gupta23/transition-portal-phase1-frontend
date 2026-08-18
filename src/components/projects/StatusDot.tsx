// components/projects/StatusDot.tsx
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import type { Project } from "@/data/mock";

type RagValue = "green" | "amber" | "red" | null;

// Color → overall_status mapping
const COLOR_TO_STATUS: Record<"green" | "amber" | "red", string> = {
  green: "In Process",
  amber: "Hold",
  red: "Cancelled",
};

/** Status applied when the manual RAG override is cleared back to blank. */
const CLEARED_STATUS = "Yet to Start";

/** The un-set dot: white fill, grey outline. */
const BLANK_STYLE = { bg: "white", border: "#d6dbe1" };

const RAG_OPTIONS = [
  {
    value: "green" as const,
    color: "#96be0d",
    border: "#7fa50b",
    label: "In Process (On track)",
  },
  {
    value: "amber" as const,
    color: "#f3af12",
    border: "#e29f0c",
    label: "Hold (Under risk)",
  },
  {
    value: "red" as const,
    color: "#ef4444",
    border: "#dc2626",
    label: "Cancelled",
  },
] as const;

/**
 * Explicit "not set" choice, shown first so blank reads as a real state rather
 * than the absence of one. Clearing previously required clicking whichever
 * colour was already active, which is undiscoverable.
 */
const BLANK_OPTION = {
  value: null,
  color: BLANK_STYLE.bg,
  border: BLANK_STYLE.border,
  label: "Not set (resets to Yet to Start)",
} as const;

interface StatusDotProps {
  status: Project["overallStatus"];
  plannedEnd?: string;
  ragStatus?: RagValue;
  editable?: boolean;
  onSetRag?: (val: RagValue, newStatus: string | null) => void;
}

export function StatusDot({
  status,
  plannedEnd,
  ragStatus,
  editable = false,
  onSetRag,
}: StatusDotProps) {
  const [open, setOpen] = useState(false);
  const [popupPos, setPopupPos] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleClick = (e: React.MouseEvent) => {
    if (!editable) return;
    e.stopPropagation();
    e.preventDefault();
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPopupPos({ top: rect.top - 8, left: rect.left + rect.width / 2 });
    }
    setOpen((o) => !o);
  };

  const isOverdue = (() => {
    if (status !== "In Process" || !plannedEnd) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [y, m, d] = plannedEnd.split("T")[0].split("-").map(Number);
    if (!y || !m || !d) return false;
    // Built from parts: `new Date("YYYY-MM-DD")` is UTC midnight, which reads
    // back as the previous day for viewers west of UTC.
    const end = new Date(y, m - 1, d);
    end.setHours(0, 0, 0, 0);
    return today > end;
  })();

  // Derive the dot colour.
  //
  // A manual RAG always wins. With none set the dot stays BLANK — it used to
  // derive green from "In Process" (and "Cut Over"), so every newly created
  // transition came up green before anyone had assessed it. Green is now
  // something a user picks, never something the app assumes.
  //
  // Two automatic exceptions remain, because blank would actively misrepresent
  // them: Cancelled / Hold are set through the Overall Status dropdown on the
  // update form, which does not touch gantt_rag_status, and an In Process
  // transition past its planned end is a real alert rather than an opinion.
  const dotStyle = (() => {
    if (ragStatus) {
      const opt = RAG_OPTIONS.find((o) => o.value === ragStatus);
      if (opt) return { bg: opt.color, border: opt.border };
    }
    if (status === "Cancelled") return { bg: "#ef4444", border: "#dc2626" };
    if (status === "Hold") return { bg: "#f3af12", border: "#e29f0c" };
    if (isOverdue) return { bg: "#ef4444", border: "#dc2626" };
    return BLANK_STYLE;
  })();

  const dotLabel = ragStatus
    ? (RAG_OPTIONS.find((o) => o.value === ragStatus)?.label ?? status)
    : dotStyle === BLANK_STYLE
      ? `${status} — status not set`
      : isOverdue
        ? `${status} — past planned end date`
        : status;

  const dot = (
    <span
      className="inline-block h-5 w-5 rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
      style={{
        backgroundColor: dotStyle.bg,
        border: `2px solid ${dotStyle.border}`,
      }}
      aria-label={dotLabel}
      title={dotLabel}
    />
  );

  if (!editable) return dot;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleClick}
        className="flex items-center justify-center w-full"
        style={{
          background: "none",
          border: "none",
          padding: 0,
          cursor: "pointer",
        }}
      >
        {dot}
      </button>

      {open &&
        popupPos &&
        createPortal(
          <div
            ref={popupRef}
            style={{
              position: "fixed",
              top: popupPos.top,
              left: popupPos.left,
              transform: "translate(-50%, -100%)",
              zIndex: 9999,
            }}
          >
            <div
              style={{
                backgroundColor: "var(--color-card)",
                border: "1px solid var(--color-border)",
                borderRadius: 8,
                padding: "6px 10px",
                boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
                display: "flex",
                flexDirection: "column",
                gap: 6,
                minWidth: 160,
              }}
            >
              <p
                style={{
                  fontSize: 9,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--color-muted-foreground)",
                  margin: 0,
                }}
              >
                Set status
              </p>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                {[BLANK_OPTION, ...RAG_OPTIONS].map((opt) => {
                  const selected = (ragStatus ?? null) === opt.value;
                  return (
                    <button
                      key={opt.value ?? "blank"}
                      type="button"
                      title={opt.label}
                      aria-label={opt.label}
                      aria-pressed={selected}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();

                        // Red means Cancelled — confirm before doing it.
                        if (
                          opt.value === "red" &&
                          ragStatus !== "red" &&
                          typeof window !== "undefined" &&
                          !window.confirm(
                            "Setting this transition to red marks it Cancelled. Continue?",
                          )
                        ) {
                          setOpen(false);
                          return;
                        }

                        // Blank clears the manual colour AND resets
                        // overall_status, so a transition that was set to red
                        // (Cancelled) can be brought back from this control.
                        const newStatus =
                          opt.value === null
                            ? CLEARED_STATUS
                            : COLOR_TO_STATUS[opt.value];
                        onSetRag?.(opt.value, newStatus);
                        setOpen(false);
                      }}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: "50%",
                        backgroundColor: opt.color,
                        border: `2px solid ${opt.border}`,
                        boxShadow: selected
                          ? `0 0 0 2px white, 0 0 0 4px ${opt.border}`
                          : "none",
                        cursor: "pointer",
                        outline: "none",
                        transition: "transform 0.1s",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.transform = "scale(1.2)")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.transform = "scale(1)")
                      }
                    />
                  );
                })}
              </div>
              <p
                style={{
                  fontSize: 9,
                  color: "var(--color-muted-foreground)",
                  margin: 0,
                  textAlign: "center",
                }}
              >
                Changes overall status
              </p>
            </div>
            <div
              style={{
                position: "absolute",
                bottom: -5,
                left: "50%",
                transform: "translateX(-50%)",
                width: 0,
                height: 0,
                borderLeft: "5px solid transparent",
                borderRight: "5px solid transparent",
                borderTop: "5px solid var(--color-border)",
              }}
            />
          </div>,
          document.body,
        )}
    </>
  );
}
