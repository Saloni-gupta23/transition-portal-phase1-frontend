// components/doi-gantt/GanttHeader.tsx
import { MONTH_LABELS } from "./constants";
import type { GanttCol } from "./types";

const DARK_TEAL = "#0b6870";
const BORDER = "1px solid rgba(0,0,0,0.35)";

interface GanttHeaderProps {
  years: number[];
  cols: GanttCol[];
}

export function GanttHeader({ years, cols }: GanttHeaderProps) {
  const yearGroups = years.map((year) => ({
    year,
    count: cols.filter((c) => c.year === year).length,
  }));

  return (
    <thead>
      {/* Year row */}
      <tr>
        <th
          colSpan={2}
          style={{ backgroundColor: DARK_TEAL, borderRight: BORDER }}
          className="py-1"
        />
        {yearGroups.map(({ year, count }) => (
          <th
            key={year}
            colSpan={count}
            style={{ backgroundColor: DARK_TEAL, borderRight: BORDER }}
            className="px-2 py-1 text-left text-[10px] font-bold text-white"
          >
            {year}
          </th>
        ))}
        {/* Status + Milestone headers span the year row */}
        <th style={{ backgroundColor: DARK_TEAL }} className="py-1" />
        <th style={{ backgroundColor: DARK_TEAL }} className="py-1" />
      </tr>

      {/* Month row */}
      <tr>
        <th
          className="w-[180px] px-3 py-1.5 text-left text-[9px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: DARK_TEAL, borderRight: BORDER }}
        >
          DOI
        </th>
        <th
          className="w-[260px] px-3 py-1.5 text-left text-[9px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: DARK_TEAL, borderRight: BORDER }}
        >
          Work Packages
        </th>
        {cols.map((col) => (
          <th
            key={col.key}
            className="px-0 py-1.5 text-center text-[9px] font-bold text-white"
            style={{
              backgroundColor: DARK_TEAL,
              minWidth: 32,
              maxWidth: 32,
              borderRight: BORDER,
            }}
          >
            {MONTH_LABELS[col.month]}
          </th>
        ))}
        {/* Status column */}
        <th
          className="w-[52px] px-1 py-1.5 text-center text-[9px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: DARK_TEAL, borderLeft: BORDER }}
        >
          Status
        </th>
        {/* Milestone column */}
        <th
          className="w-[52px] px-1 py-1.5 text-center text-[9px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: DARK_TEAL, borderLeft: BORDER }}
        >
          Mile.
        </th>
      </tr>
    </thead>
  );
}
