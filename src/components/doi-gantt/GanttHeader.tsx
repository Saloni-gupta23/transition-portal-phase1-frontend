// components/doi-gantt/GanttHeader.tsx

import { BRANDTEAL, MONTH_LABELS } from "./constants";
import type { GanttCol } from "./types";

interface GanttHeaderProps {
  years: number[];
  cols: GanttCol[];
}

export function GanttHeader({ years, cols }: GanttHeaderProps) {
  // Group cols by year so we can show year label above months
  const yearGroups = years.map((year) => ({
    year,
    count: cols.filter((c) => c.year === year).length,
  }));

  return (
    <thead>
      {/* Single header row — no year row above */}
      <tr>
        <th
          className="w-[150px] border-r border-white/30 px-3 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: BRANDTEAL }}
        >
          DOI
        </th>
        <th
          className="w-[220px] border-r border-white/30 px-3 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: BRANDTEAL }}
        >
          Work Packages
        </th>
        {cols.map((col) => (
          <th
            key={col.key}
            className="border-r border-white/30 px-0 py-3 text-center text-[10px] font-bold text-white last:border-r-0"
            style={{ backgroundColor: BRANDTEAL, minWidth: 36 }}
          >
            {/* Show year above month when it's the first month of a year */}
            {col.month === 0 ? (
              <div className="flex flex-col items-center leading-tight">
                <span className="text-[9px] opacity-70">{col.year}</span>
                <span>{MONTH_LABELS[col.month]}</span>
              </div>
            ) : (
              MONTH_LABELS[col.month]
            )}
          </th>
        ))}
        <th
          className="w-[60px] px-2 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: BRANDTEAL }}
        >
          Status
        </th>
      </tr>
    </thead>
  );
}
