// components/projects/RagColorPopup.tsx
import { createPortal } from "react-dom";

export type RagValue = "green" | "amber" | "red" | null;

export const TICK_COLORS: Record<string, { bg: string; border: string }> = {
  green: { bg: "#96be0d", border: "#7fa50b" },
  amber: { bg: "#f3af12", border: "#e29f0c" },
  red: { bg: "#ef4444", border: "#dc2626" },
};

interface RagColorPopupProps {
  current: RagValue;
  popupRef: React.RefObject<HTMLDivElement>;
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
        {(["green", "amber", "red"] as const).map((val) => {
          const c = TICK_COLORS[val];
          return (
            <button
              key={val}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onSelect(current === val ? null : val);
              }}
              style={{
                width: 20,
                height: 20,
                borderRadius: "50%",
                backgroundColor: c.bg,
                border: `2px solid ${c.border}`,
                boxShadow:
                  current === val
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
    document.body
  );
}
