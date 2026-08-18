// components/projects/TickCell.tsx
import { useState, useRef, useEffect } from "react";
import {
  RagColorPopup,
  TICK_COLORS,
  EMPTY_TICK,
  type RagValue,
} from "./RagColorPopup";

function useRagPopup() {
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

  const openPopup = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPopupPos({ top: rect.top - 8, left: rect.left + rect.width / 2 });
    }
    setOpen((o) => !o);
  };

  return { open, setOpen, popupPos, buttonRef, popupRef, openPopup };
}

function coloredCircle(color: RagValue) {
  const colors = color ? TICK_COLORS[color] : null;
  return {
    bg: colors?.bg ?? EMPTY_TICK.bg,
    border: colors?.border ?? EMPTY_TICK.border,
    tick: colors ? "white" : EMPTY_TICK.tickColor,
  };
}

// ── DOI Badge cell — stores in doi_stages.badge_color ────────────────────────

interface DoiBadgeCellProps {
  checked: boolean;
  badgeColor: RagValue;
  editable: boolean;
  onSetColor?: (color: RagValue) => void;
}

export function DoiBadgeCell({
  checked,
  badgeColor,
  editable,
  onSetColor,
}: DoiBadgeCellProps) {
  const { open, setOpen, popupPos, buttonRef, popupRef, openPopup } =
    useRagPopup();

  if (!checked) return null;

  const { bg, border, tick } = coloredCircle(badgeColor);
  const circle = (
    <span
      className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold shadow-sm"
      style={{
        backgroundColor: bg,
        border: `2px solid ${border}`,
        color: tick,
      }}
    >
      ✓
    </span>
  );

  if (!editable) return circle;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={openPopup}
        style={{
          background: "none",
          border: "none",
          padding: 0,
          cursor: "pointer",
        }}
      >
        {circle}
      </button>
      {open && popupPos && (
        <RagColorPopup
          current={badgeColor}
          popupRef={popupRef}
          popupPos={popupPos}
          onSelect={(color) => {
            onSetColor?.(color);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

// ── Workflow tick cell — stores in doi_workflows.tick_color ───────────────────

interface WorkflowCellProps {
  checked: boolean;
  tickColor: RagValue;
  editable: boolean;
  /**
   * The workflow has both a start and an end date. Dated-but-unticked
   * workflows are colourable too — waiting for the DOI page checkbox meant a
   * workflow that was plainly under way could not be marked at risk.
   */
  hasDates?: boolean;
  onSetColor?: (color: RagValue) => void;
}

export function WorkflowCell({
  checked,
  tickColor,
  editable,
  hasDates = false,
  onSetColor,
}: WorkflowCellProps) {
  const { open, setOpen, popupPos, buttonRef, popupRef, openPopup } =
    useRagPopup();

  // Nothing planned yet — no dates and not ticked, so there is no status to give.
  if (!checked && !hasDates) {
    return (
      <span
        className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-border/40 bg-white/60"
        title="No dates set yet"
      />
    );
  }

  const { bg, border, tick } = coloredCircle(tickColor);
  const circle = (
    <span
      className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold shadow-sm"
      style={{
        backgroundColor: bg,
        border: `2px solid ${border}`,
        color: tick,
      }}
      title={checked ? "Complete" : "Dates set — not yet complete"}
    >
      {/* The check mark tracks completion, not colour, so a dated-but-unfinished
          workflow can carry a status without claiming to be done. */}
      {checked ? "✓" : ""}
    </span>
  );

  if (!editable) return circle;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={openPopup}
        style={{
          background: "none",
          border: "none",
          padding: 0,
          cursor: "pointer",
        }}
      >
        {circle}
      </button>
      {open && popupPos && (
        <RagColorPopup
          current={tickColor}
          popupRef={popupRef}
          popupPos={popupPos}
          onSelect={(color) => {
            onSetColor?.(color);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
