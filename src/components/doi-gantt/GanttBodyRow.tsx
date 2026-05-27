// components/doi-gantt/GanttBodyRow.tsx

import { cn } from "@/lib/utils";
import { BRANDTEAL, COLORDONE, COLORPROGRESS } from "./constants";
import type { GanttCol, GanttRow, GroupedStage } from "./types";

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

  return (
    <tr className="border-t border-border/40 transition-colors hover:bg-muted/10">
      {/* Stage label cell — only on first row of the group (rowspan) */}
      {rowIndex === 0 && (
        <td
          rowSpan={rows.length}
          className="align-top border-r border-border/50 bg-card p-0"
        >
          <button
            type="button"
            onClick={() => onStageClick?.(stageDef.key)}
            className="group relative flex h-full min-h-[40px] w-full items-center px-3 py-3 text-left transition-colors hover:bg-muted/30"
          >
            {/* Coloured left accent bar */}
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
      <td className="border-r border-border/50 bg-card px-3 py-2.5 align-middle text-[11px] leading-snug text-foreground">
        {row.label}
      </td>

      {/* Month cells */}
      {cols.map((col) => {
        const inRange = row.bar
          ? col.key >= row.bar.startKey && col.key <= row.bar.endKey
          : false;
        return (
          <td
            key={col.key}
            className="relative border-r border-border/20 bg-card p-0 last:border-r-0"
            style={{ height: 36 }}
          >
            {inRange && (
              <div
                className="absolute inset-x-0 inset-y-[5px] transition-colors"
                style={{ backgroundColor: row.color }}
              />
            )}
          </td>
        );
      })}

      {/* Status dot */}
      <td className="bg-card px-2 py-2 text-center align-middle">
        <span
          className={cn(
            "inline-block h-2.5 w-2.5 rounded-full",
            row.statusDot === "done" && "bg-rag-green",
            row.statusDot === "progress" && "bg-yellow-500",
            row.statusDot === "empty" && "bg-slate-300"
          )}
        />
      </td>
    </tr>
  );
}
