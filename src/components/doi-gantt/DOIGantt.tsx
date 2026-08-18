// components/doi-gantt/DOIGantt.tsx
import type { ApiDOIStage } from "@/services/doiService";
import type { RagStatus } from "./RagStatusCell";
import { GanttHeader } from "./GanttHeader";
import { GanttBodyRow } from "./GanttBodyRow";
import { GanttLegend } from "./GanttLegend";
import { buildCols, buildGanttRows, groupRows } from "./utils";

interface DOIGanttProps {
  project: { id: string; currentDOI?: number };
  doiStages: ApiDOIStage[];
  onStageClick?: (stageKey: string) => void;
  onSetMilestone?: (
    stageKey: string,
    workflowSeq: number,
    type: "milestone" | "golive" | "monitoring" | null,
  ) => void;
  onSetRagStatus?: (
    stageKey: string,
    /** Every workflow behind the clicked row — a row can cover several. */
    workflowSeqs: number[],
    status: RagStatus,
  ) => void;
  editable?: boolean;
}

export function DOIGantt({
  project,
  doiStages,
  onStageClick,
  onSetMilestone,
  onSetRagStatus,
  editable = false,
}: DOIGanttProps) {
  if (!doiStages || doiStages.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
        No DOI stage data available yet.
      </div>
    );
  }

  const currentDOI = project.currentDOI ?? 1;
  const { years, cols } = buildCols(doiStages);

  const ganttRows = buildGanttRows(
    doiStages,
    currentDOI,
    editable ? onSetMilestone : undefined,
    editable ? onSetRagStatus : undefined,
  );
  const grouped = groupRows(ganttRows);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="overflow-x-auto">
        <table
          className="w-full border-collapse text-[11px]"
          style={{ minWidth: 370 + cols.length * 36 }}
        >
          <GanttHeader years={years} cols={cols} />
          <tbody>
            {grouped.map((group) =>
              group.rows.map((row, rowIndex) => (
                <GanttBodyRow
                  key={`${group.stageDef.key}-${rowIndex}`}
                  group={group}
                  row={row}
                  rowIndex={rowIndex}
                  cols={cols}
                  currentDOI={currentDOI}
                  onStageClick={onStageClick}
                />
              )),
            )}
          </tbody>
        </table>
      </div>
      <GanttLegend />
    </div>
  );
}
