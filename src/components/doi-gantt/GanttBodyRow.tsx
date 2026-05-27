// components/doi-gantt/GanttBodyRow.tsx

import { BRANDTEAL, COLORDONE, COLORPROGRESS } from "./constants";
import { StatusIcon } from "./StatusIcon";
import type { GanttCol, GanttRow, GroupedStage } from "./types";

const GRID_LINE = "rgba(0,0,0,0.18)";
const ROW_LINE = "rgba(0,0,0,0.12)";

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
  const isCurrent = stageDef.stage === currentDOI;
  const isComplete = stageDef.stage < currentDOI;

  const firstInRange = row.bar
    ? cols.findIndex(
        (c) => c.key >= row.bar!.startKey && c.key <= row.bar!.endKey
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

  return (
    <tr style={{ borderTop: `1px solid ${ROW_LINE}` }}>
      {/* Stage label — rowspan */}
      {rowIndex === 0 && (
        <td
          rowSpan={rows.length}
          className="align-top bg-card p-0"
          style={{ borderRight: `1px solid ${GRID_LINE}` }}
        >
          <button
            type="button"
            onClick={() => onStageClick?.(stageDef.key)}
            className="group relative flex h-full min-h-[34px] w-full items-center px-3 py-2 text-left transition-colors hover:bg-muted/30"
          >
            <div
              className="absolute bottom-0 left-0 top-0 w-[3px]"
              style={{
                backgroundColor: isComplete
                  ? COLORDONE
                  : isCurrent
                    ? COLORPROGRESS
                    : "#d1d5db",
              }}
            />
            <div className="flex items-center gap-1.5 pl-2">
              <span
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                style={{
                  backgroundColor: isComplete
                    ? COLORDONE
                    : isCurrent
                      ? BRANDTEAL
                      : "#9ca3af",
                }}
              >
                {stageDef.stage}
              </span>
              <span className="text-[11px] font-semibold leading-tight text-foreground">
                DOI {stageDef.stage} {stageDef.title}
              </span>
            </div>
          </button>
        </td>
      )}

      {/* Work package label */}
      <td
        className="bg-card px-3 py-2 align-middle text-[11px] leading-snug text-foreground"
        style={{ borderRight: `1px solid ${GRID_LINE}` }}
      >
        {row.label}
      </td>

      {/* Month cells — continuous bar via z-index over box-shadow grid lines */}
      {cols.map((col, colIndex) => {
        const inRange =
          hasBar && colIndex >= firstInRange && colIndex <= lastInRange;
        const isFirst = colIndex === firstInRange;
        const isLast = colIndex === lastInRange;
        const isLastCol = colIndex === cols.length - 1;

        return (
          <td
            key={col.key}
            className="relative bg-card p-0"
            style={{
              height: 34,
              boxShadow: !isLastCol ? `inset -1px 0 0 ${GRID_LINE}` : "none",
            }}
          >
            {inRange && (
              <div
                style={{
                  position: "absolute",
                  zIndex: 1,
                  top: 4,
                  bottom: 4,
                  left: isFirst ? 3 : 0,
                  right: isLast ? 3 : 0,
                  borderRadius:
                    isFirst && isLast
                      ? 4
                      : isFirst
                        ? "4px 0 0 4px"
                        : isLast
                          ? "0 4px 4px 0"
                          : 0,
                  backgroundColor: row.striped ? "transparent" : row.color,
                  backgroundImage: row.striped
                    ? `repeating-linear-gradient(
                        45deg,
                        ${row.color} 0px, ${row.color} 5px,
                        rgba(255,255,255,0.6) 5px, rgba(255,255,255,0.6) 10px
                      )`
                    : undefined,
                }}
              />
            )}
          </td>
        );
      })}

      {/* Status — uses shared StatusIcon (circle or triangle) */}
      <td
        className="bg-card px-2 py-2 text-center align-middle"
        style={{ borderLeft: `1px solid ${GRID_LINE}` }}
      >
        <StatusIcon status={row.statusDot} />
      </td>
    </tr>
  );
}
