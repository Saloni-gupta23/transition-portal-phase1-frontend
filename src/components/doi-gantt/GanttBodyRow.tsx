// components/doi-gantt/GanttBodyRow.tsx
import { StatusIcon } from "./StatusIcon";
import { GanttBarCell } from "./GanttBar";
import { MilestoneCell } from "./MilestoneCell";
import { RagStatusCell } from "./RagStatusCell";
import type { GanttCol, GanttRow, GroupedStage } from "./types";

const GRID_LINE = "1px solid rgba(0,0,0,0.45)";
const ROW_LINE = "1px solid rgba(0,0,0,0.18)";
const ROW_H = 34;

interface GanttBodyRowProps {
  group: GroupedStage;
  row: GanttRow;
  rowIndex: number;
  cols: GanttCol[];
  currentDOI: number;
  onStageClick?: (stageKey: string) => void;
}

export function GanttBodyRow({
  group,
  row,
  rowIndex,
  cols,
  currentDOI,
  onStageClick,
}: GanttBodyRowProps) {
  const { stageDef, rows } = group;

  const firstInRange = row.bar
    ? cols.findIndex(
        (c) => c.key >= row.bar!.startKey && c.key <= row.bar!.endKey,
      )
    : -1;

  const lastInRange = row.bar
    ? (() => {
        let last = -1;
        cols.forEach((c, i) => {
          if (c.key >= row.bar!.startKey && c.key <= row.bar!.endKey) last = i;
        });
        return last;
      })()
    : -1;

  const hasBar = firstInRange !== -1 && lastInRange !== -1;
  const milestoneType = row.milestoneType ?? null;
  const stageColor = {
    brand: "var(--brand)",
    teal: "var(--teal)",
    warning: "var(--rag-amber)",
    danger: "var(--rag-red)",
    success: "var(--rag-green)",
    info: "#4f46e5",
  }[stageDef.accent];

  return (
    <tr style={{ borderTop: ROW_LINE, height: ROW_H }}>
      {/* DOI label — rowspan */}
      {rowIndex === 0 && (
        <td
          rowSpan={rows.length}
          className="bg-card p-0"
          style={{
            borderRight: GRID_LINE,
            verticalAlign: "middle",
            height: ROW_H * rows.length,
          }}
        >
          <button
            type="button"
            onClick={() => onStageClick?.(stageDef.key)}
            className="flex h-full w-full items-center gap-2 px-2 py-1 text-left transition-colors hover:bg-muted/20"
          >
            <span
              className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
              style={{ backgroundColor: stageColor }}
            >
              {stageDef.stage}
            </span>
            <span className="text-[11px] font-semibold text-foreground leading-tight">
              DOI {stageDef.stage} {stageDef.title}
            </span>
          </button>
        </td>
      )}

      {/* Work package label */}
      <td
        className="bg-card px-2 py-0 align-middle"
        style={{
          borderRight: GRID_LINE,
          height: ROW_H,
          maxWidth: 260,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            overflowX: "auto",
            whiteSpace: "nowrap",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
          className="text-[11px] text-foreground [&::-webkit-scrollbar]:hidden"
        >
          {row.label}
        </div>
      </td>

      {/* Month / bar cells */}
      {cols.map((col, colIndex) =>
        hasBar ? (
          <GanttBarCell
            key={col.key}
            colIndex={colIndex}
            firstInRange={firstInRange}
            lastInRange={lastInRange}
            milestoneType={milestoneType}
            color={row.color}
            isLastCol={colIndex === cols.length - 1}
            startDate={row.barStartDate}
            endDate={row.barEndDate}
          />
        ) : (
          <td
            key={col.key}
            className="relative bg-card p-0"
            style={{
              height: ROW_H,
              width: 32,
              maxWidth: 32,
              boxShadow:
                colIndex !== cols.length - 1
                  ? `inset -1px 0 0 rgba(0,0,0,0.45)`
                  : "none",
            }}
          />
        ),
      )}

      {/* Status dot — now manual RAG selection */}
      <td
        className="bg-card px-1 text-center align-middle"
        style={{ borderLeft: GRID_LINE, height: ROW_H, width: 52 }}
      >
        <RagStatusCell
          ragStatus={row.ragStatus ?? null}
          onSet={row.onSetRagStatus}
          editable={!!row.onSetRagStatus}
        />
      </td>

      {/* Milestone column */}
      <td
        className="bg-card px-1 text-center align-middle"
        style={{ borderLeft: GRID_LINE, height: ROW_H, width: 52 }}
      >
        <MilestoneCell
          milestoneType={milestoneType}
          stageKey={stageDef.key}
          allowGoLive={row.allowGoLive}
          onSet={row.onSetMilestone}
          editable={!!row.onSetMilestone}
        />
      </td>
    </tr>
  );
}
