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

  // Derive dot color — manual ragStatus takes priority, then status-derived
  const dotStyle = (() => {
    if (ragStatus) {
      const opt = RAG_OPTIONS.find((o) => o.value === ragStatus);
      if (opt) return { bg: opt.color, border: opt.border };
    }
    if (status === "Cancelled") return { bg: "#ef4444", border: "#dc2626" };
    if (status === "Hold") return { bg: "#f3af12", border: "#e29f0c" };
    if (status === "Yet to Start") return { bg: "white", border: "#d6dbe1" };
    if (status === "In Process") {
      if (plannedEnd) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const end = new Date(plannedEnd.split("T")[0]);
        end.setHours(0, 0, 0, 0);
        if (today > end) return { bg: "#ef4444", border: "#dc2626" };
      }
      return { bg: "#96be0d", border: "#7fa50b" };
    }
    if (status === "Cut Over") return { bg: "#96be0d", border: "#7fa50b" };
    return { bg: "white", border: "#d6dbe1" };
  })();

  const dot = (
    <span
      className="inline-block h-5 w-5 rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
      style={{
        backgroundColor: dotStyle.bg,
        border: `2px solid ${dotStyle.border}`,
      }}
      aria-label={status}
      title={status}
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
                {RAG_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    title={opt.label}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      // Clicking current color clears it (null = reset to auto)
                      const newRag = ragStatus === opt.value ? null : opt.value;
                      const newStatus = newRag ? COLOR_TO_STATUS[newRag] : null;
                      onSetRag?.(newRag, newStatus);
                      setOpen(false);
                    }}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: "50%",
                      backgroundColor: opt.color,
                      border: `2px solid ${opt.border}`,
                      boxShadow:
                        ragStatus === opt.value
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
                ))}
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
          document.body
        )}
    </>
  );
}
