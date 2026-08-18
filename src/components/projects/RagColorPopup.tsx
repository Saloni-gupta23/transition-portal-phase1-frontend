// components/projects/RagColorPopup.tsx
import { createPortal } from "react-dom";

export type RagValue = "green" | "amber" | "red" | null;

export const TICK_COLORS: Record<string, { bg: string; border: string }> = {
  green: { bg: "#96be0d", border: "#7fa50b" },
  amber: { bg: "#f3af12", border: "#e29f0c" },
  red: { bg: "#ef4444", border: "#dc2626" },
};

/** How an uncoloured tick renders: white fill, teal outline, teal check. */
export const EMPTY_TICK = {
  bg: "white",
  border: "#0a7c86",
  tickColor: "#0a7c86",
};

const OPTIONS: Array<{ value: RagValue; label: string }> = [
  // Blank first, so "no colour" reads as a state you pick rather than the
  // absence of one. It used to be reachable only by clicking whichever colour
  // was already active, which nobody could be expected to discover.
  { value: null, label: "No colour (empty tick)" },
  { value: "green", label: "Green — on track" },
  { value: "amber", label: "Amber — under risk" },
  { value: "red", label: "Red — not achievable" },
];

interface RagColorPopupProps {
  current: RagValue;
  // React 19: useRef<T>(null) yields RefObject<T | null>.
  popupRef: React.RefObject<HTMLDivElement | null>;
  popupPos: { top: number; left: number };
  onSelect: (val: RagValue) => void;
}

export function RagColorPopup({
  current,
  popupRef,
  popupPos,
  onSelect,
}: RagColorPopupProps) {
  return createPortal(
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
          padding: "6px 8px",
          boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        {OPTIONS.map((opt) => {
          const c = opt.value ? TICK_COLORS[opt.value] : EMPTY_TICK;
          const selected = (current ?? null) === opt.value;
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
                // A plain set, not a toggle — clearing is the blank swatch's
                // job now, so re-picking the active colour is a no-op instead
                // of a surprise reset.
                onSelect(opt.value);
              }}
              style={{
                width: 20,
                height: 20,
                borderRadius: "50%",
                backgroundColor: c.bg,
                border: `2px solid ${c.border}`,
                boxShadow: selected
                  ? `0 0 0 2px white, 0 0 0 4px ${c.border}`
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
  );
}
