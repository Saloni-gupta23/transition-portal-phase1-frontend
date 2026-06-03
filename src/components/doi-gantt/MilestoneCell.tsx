// components/doi-gantt/MilestoneCell.tsx
import { useState, useRef, useEffect } from "react";
import {
  TriangleIcon,
  CheckboxEmpty,
  MonitoringArrow,
  MILESTONE_TEAL,
  GOLIVE_BLACK,
  type MilestoneType,
} from "./MilestoneIcons";

interface MilestoneCellProps {
  milestoneType: MilestoneType;
  stageKey: string;
  onSet?: (type: MilestoneType) => void;
  editable: boolean;
}

export function MilestoneCell({
  milestoneType,
  stageKey,
  onSet,
  editable,
}: MilestoneCellProps) {
  if (stageKey === "monitoring") {
    return (
      <MonitoringCell
        milestoneType={milestoneType}
        onSet={onSet}
        editable={editable}
      />
    );
  }

  if (stageKey === "execution") {
    return (
      <ExecutionMilestoneCell
        milestoneType={milestoneType}
        onSet={onSet}
        editable={editable}
      />
    );
  }

  // DOI-1, 2, 3 — simple teal milestone toggle
  return (
    <SimpleMilestoneCell
      milestoneType={milestoneType}
      onSet={onSet}
      editable={editable}
    />
  );
}

// ── DOI-5 monitoring cell ─────────────────────────────────────────────────────

function MonitoringCell({
  milestoneType,
  onSet,
  editable,
}: Pick<MilestoneCellProps, "milestoneType" | "onSet" | "editable">) {
  const isActive = milestoneType === "monitoring";

  return (
    <div className="flex items-center justify-center w-full">
      {editable ? (
        <button
          type="button"
          title={isActive ? "Clear monitoring" : "Set monitoring"}
          onClick={() => onSet?.(isActive ? null : "monitoring")}
          className="flex items-center justify-center rounded p-0.5 transition-colors hover:bg-muted"
        >
          <MonitoringArrow active={isActive} />
        </button>
      ) : isActive ? (
        <MonitoringArrow active />
      ) : (
        <span className="text-muted-foreground/30 text-[10px]">—</span>
      )}
    </div>
  );
}

// ── DOI-1, 2, 3 simple teal milestone toggle ──────────────────────────────────

function SimpleMilestoneCell({
  milestoneType,
  onSet,
  editable,
}: Pick<MilestoneCellProps, "milestoneType" | "onSet" | "editable">) {
  const isSet = milestoneType === "milestone";

  return (
    <div className="flex items-center justify-center w-full">
      {editable ? (
        <button
          type="button"
          title={isSet ? "Clear milestone" : "Mark as milestone"}
          onClick={() => onSet?.(isSet ? null : "milestone")}
          className="flex items-center justify-center w-full"
        >
          {isSet ? (
            <TriangleIcon color={MILESTONE_TEAL} title="Milestone Completed" />
          ) : (
            <CheckboxEmpty />
          )}
        </button>
      ) : isSet ? (
        <TriangleIcon color={MILESTONE_TEAL} title="Milestone Completed" />
      ) : (
        <span className="text-muted-foreground/30 text-[10px]">—</span>
      )}
    </div>
  );
}

// ── DOI-4 execution cell with popup ──────────────────────────────────────────

function ExecutionMilestoneCell({
  milestoneType,
  onSet,
  editable,
}: Pick<MilestoneCellProps, "milestoneType" | "onSet" | "editable">) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSelect = (type: "milestone" | "golive" | null) => {
    onSet?.(type);
    setOpen(false);
  };

  const currentIcon =
    milestoneType === "milestone" ? (
      <TriangleIcon color={MILESTONE_TEAL} title="Milestone Completed" />
    ) : milestoneType === "golive" ? (
      <TriangleIcon color={GOLIVE_BLACK} title="Go Live" />
    ) : (
      <CheckboxEmpty />
    );

  return (
    <div ref={ref} className="relative flex items-center justify-center w-full">
      {editable ? (
        <button
          type="button"
          title="Set milestone type"
          onClick={() => setOpen((o) => !o)}
          className="flex items-center justify-center w-full"
        >
          {currentIcon}
        </button>
      ) : (
        currentIcon
      )}

      {open && (
        <MilestonePopup milestoneType={milestoneType} onSelect={handleSelect} />
      )}
    </div>
  );
}

// ── Popup ─────────────────────────────────────────────────────────────────────

function MilestonePopup({
  milestoneType,
  onSelect,
}: {
  milestoneType: MilestoneType;
  onSelect: (type: "milestone" | "golive" | null) => void;
}) {
  return (
    <div
      className="absolute z-50 bottom-full mb-1 right-0 flex flex-col gap-1 rounded-lg border border-border bg-card p-2 shadow-elevated"
      style={{ minWidth: 148 }}
    >
      <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground px-1 pb-1">
        Select type
      </p>
      <button
        type="button"
        onClick={() => onSelect("milestone")}
        className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium hover:bg-muted transition-colors text-left"
      >
        <TriangleIcon color={MILESTONE_TEAL} title="" />
        <span>Milestone Completed</span>
      </button>
      <button
        type="button"
        onClick={() => onSelect("golive")}
        className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium hover:bg-muted transition-colors text-left"
      >
        <TriangleIcon color={GOLIVE_BLACK} title="" />
        <span>Go Live</span>
      </button>
      {milestoneType && (
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-muted transition-colors text-left border-t border-border mt-1 pt-2"
        >
          <span>✕ Clear</span>
        </button>
      )}
    </div>
  );
}
