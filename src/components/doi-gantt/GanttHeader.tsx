// components/doi-gantt/GanttHeader.tsx

import { BRANDTEAL, MONTH_LABELS } from "./constants";
import type { GanttCol } from "./types";

interface GanttHeaderProps {
  years: number[];
  cols: GanttCol[];
}

export function GanttHeader({ years, cols }: GanttHeaderProps) {
  return (
    <thead>
      {/* Year row */}
      <tr>
        <th
          className="w-[150px] border-r border-white/20 px-3 py-2"
          style={{ backgroundColor: BRANDTEAL }}
        />
        <th
          className="w-[220px] border-r border-white/20 px-3 py-2"
          style={{ backgroundColor: BRANDTEAL }}
        />
        {years.map((year) => (
          <th
            key={year}
            colSpan={12}
            className="border-r border-white/20 px-2 py-2 text-center text-[11px] font-bold text-white"
            style={{ backgroundColor: BRANDTEAL }}
          >
            {year}
          </th>
        ))}
        <th className="w-[56px]" style={{ backgroundColor: BRANDTEAL }} />
      </tr>

      {/* Month row */}
      <tr>
        <th
          className="border-r border-white/20 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: BRANDTEAL }}
        >
          Degree of Implementation DOI
        </th>
        <th
          className="border-r border-white/20 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: BRANDTEAL }}
        >
          Work packages
        </th>
        {cols.map((col) => (
          <th
            key={col.key}
            className="border-r border-white/20 px-0 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-white last:border-r-0"
            style={{ backgroundColor: BRANDTEAL }}
          >
            {MONTH_LABELS[col.month]}
          </th>
        ))}
        <th
          className="px-2 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: BRANDTEAL }}
        >
          Status
        </th>
      </tr>
    </thead>
  );
}
