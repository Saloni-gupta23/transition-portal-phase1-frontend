// components/doi-gantt/RagStatusCell.tsx
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

export type RagStatus = "green" | "amber" | "red" | null;

const RAG_OPTIONS: Array<{
  value: "green" | "amber" | "red";
  color: string;
  border: string;
  label: string;
}> = [
  { value: "green", color: "#96be0d", border: "#7fa50b", label: "On track" },
  {
    value: "amber",
    color: "#f3af12",
    border: "#e29f0c",
    label: "Deliver under risk",
  },
  {
    value: "red",
    color: "#ef4444",
    border: "#dc2626",
    label: "Delivery not achievable",
  },
];

/**
 * Explicit "not set", drawn the way the unset StatusCircle below is drawn.
 * Shown first — clearing previously meant clicking whichever colour was
 * already active, which is undiscoverable.
 */
const BLANK_OPTION = {
  value: null,
  color: "white",
  border: "#9ca3af",
  label: "Not set",
} as const;

const PICKER_OPTIONS = [BLANK_OPTION, ...RAG_OPTIONS];

interface RagStatusCellProps {
  ragStatus: RagStatus;
  onSet?: (status: RagStatus) => void;
  editable: boolean;
}

export function RagStatusCell({
  ragStatus,
  onSet,
  editable,
}: RagStatusCellProps) {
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
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleOpen = () => {
    if (!editable) return;
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPopupPos({
        top: rect.top - 8, // above the button
        left: rect.left + rect.width / 2,
      });
    }
    setOpen((o) => !o);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        disabled={!editable}
        onClick={handleOpen}
        title={
          RAG_OPTIONS.find((o) => o.value === ragStatus)?.label ??
          "Click to set status"
        }
        className="flex items-center justify-center w-full"
        style={{
          cursor: editable ? "pointer" : "default",
          background: "none",
          border: "none",
          padding: 0,
        }}
      >
        <StatusCircle ragStatus={ragStatus} />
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
            {/* Popup box */}
            <div
              style={{
                backgroundColor: "var(--color-card)",
                border: "1px solid var(--color-border)",
                borderRadius: 8,
                padding: "6px 8px",
                boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              {PICKER_OPTIONS.map((opt) => {
                const selected = (ragStatus ?? null) === opt.value;
                return (
                  <button
                    key={opt.value ?? "blank"}
                    type="button"
                    title={opt.label}
                    aria-label={opt.label}
                    aria-pressed={selected}
                    onClick={() => {
                      // A plain set, not a toggle — the blank swatch clears.
                      onSet?.(opt.value);
                      setOpen(false);
                    }}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: "50%",
                      backgroundColor: opt.color,
                      border: `2px solid ${opt.border}`,
                      boxShadow: selected
                        ? `0 0 0 2px white, 0 0 0 4px ${opt.border}`
                        : "none",
                      cursor: "pointer",
                      outline: "none",
                      flexShrink: 0,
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
            {/* Caret arrow */}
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

// ── Status circle ─────────────────────────────────────────────────────────────

export function StatusCircle({ ragStatus }: { ragStatus: RagStatus }) {
  const opt = RAG_OPTIONS.find((o) => o.value === ragStatus);

  if (!opt) {
    return (
      <span
        style={{
          display: "inline-block",
          width: 12,
          height: 12,
          borderRadius: "50%",
          backgroundColor: "white",
          border: "2px solid #9ca3af",
        }}
        title="Not started"
      />
    );
  }

  return (
    <span
      style={{
        display: "inline-block",
        width: 12,
        height: 12,
        borderRadius: "50%",
        backgroundColor: opt.color,
        border: `2px solid ${opt.border}`,
        boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
      }}
      title={opt.label}
    />
  );
}
