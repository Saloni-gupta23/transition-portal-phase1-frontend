// components/doi-gantt/MilestoneCell.tsx
import { useState, useRef, useEffect } from "react";
import { Check } from "lucide-react";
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
  /** DOI-5 and DOI-4's last work package — the only rows offering Go Live. */
  allowGoLive: boolean;
  onSet?: (type: MilestoneType) => void;
  editable: boolean;
}

// "Milestone completed" is set automatically once all of a row's workflows are
// ticked and green (backend utils/doiStatus.js); these cells also let it be
// set by hand, and Go Live on the rows that allow it.
export function MilestoneCell({
  milestoneType,
  stageKey,
  allowGoLive,
  onSet,
  editable,
}: MilestoneCellProps) {
  if (allowGoLive) {
    return (
      <GoLiveMilestoneCell
        milestoneType={milestoneType}
        withMonitoring={stageKey === "monitoring"}
        onSet={onSet}
        editable={editable}
      />
    );
  }

  // DOI-1, 2, 3 and DOI-4 rows before the last — simple teal milestone toggle
  return (
    <SimpleMilestoneCell
      milestoneType={milestoneType}
      onSet={onSet}
      editable={editable}
    />
  );
}

// ── Simple teal milestone toggle ──────────────────────────────────────────────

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

// ── DOI-4 last work package / DOI-5: Milestone or Go Live popup ──────────────

function GoLiveMilestoneCell({
  milestoneType,
  withMonitoring,
  onSet,
  editable,
}: Pick<MilestoneCellProps, "milestoneType" | "onSet" | "editable"> & {
  withMonitoring: boolean;
}) {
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

  const handleSelect = (type: MilestoneType) => {
    onSet?.(type);
    setOpen(false);
  };

  const currentIcon =
    milestoneType === "milestone" ? (
      <TriangleIcon color={MILESTONE_TEAL} title="Milestone Completed" />
    ) : milestoneType === "golive" ? (
      <TriangleIcon color={GOLIVE_BLACK} title="Go Live" />
    ) : milestoneType === "monitoring" ? (
      <MonitoringArrow active />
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
        <MilestonePopup
          milestoneType={milestoneType}
          withMonitoring={withMonitoring}
          onSelect={handleSelect}
        />
      )}
    </div>
  );
}

// ── Popup ─────────────────────────────────────────────────────────────────────

function MilestonePopup({
  milestoneType,
  withMonitoring,
  onSelect,
}: {
  milestoneType: MilestoneType;
  withMonitoring: boolean;
  onSelect: (type: MilestoneType) => void;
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
        aria-pressed={milestoneType === "milestone"}
        className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium hover:bg-muted transition-colors text-left"
      >
        <TriangleIcon color={MILESTONE_TEAL} title="" />
        <span>Milestone Completed</span>
        {milestoneType === "milestone" && (
          <Check className="ml-auto h-3.5 w-3.5" />
        )}
      </button>
      <button
        type="button"
        onClick={() => onSelect("golive")}
        aria-pressed={milestoneType === "golive"}
        className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium hover:bg-muted transition-colors text-left"
      >
        <TriangleIcon color={GOLIVE_BLACK} title="" />
        <span>Go Live</span>
        {milestoneType === "golive" && (
          <Check className="ml-auto h-3.5 w-3.5" />
        )}
      </button>
      {withMonitoring && (
        <button
          type="button"
          onClick={() => onSelect("monitoring")}
          aria-pressed={milestoneType === "monitoring"}
          className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium hover:bg-muted transition-colors text-left"
        >
          <MonitoringArrow active />
          <span>Monitoring ongoing</span>
          {milestoneType === "monitoring" && (
            <Check className="ml-auto h-3.5 w-3.5" />
          )}
        </button>
      )}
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
