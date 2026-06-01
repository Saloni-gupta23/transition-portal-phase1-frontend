// components/projects/ProjectToolbar.tsx
import { Search } from "lucide-react";
import type { SSCType } from "@/data/mock";
import { ExportButton } from "@/components/ExportButton";

interface ProjectsToolbarProps {
  query: string;
  onQueryChange: (value: string) => void;
  sscType: SSCType | "ALL";
  onSSCTypeChange: (value: SSCType | "ALL") => void;
  status: string;
  onStatusChange: (value: string) => void;
}

export function ProjectsToolbar({
  query,
  onQueryChange,
  sscType,
  onSSCTypeChange,
  status,
  onStatusChange,
}: ProjectsToolbarProps) {
  return (
    <div className="border-b border-border px-4 py-3 md:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        {/* Search */}
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search projects"
            className="h-10 w-full rounded-2xl border border-border bg-background pl-11 pr-4 text-sm outline-none ring-ring/30 focus:border-ring focus:ring-2"
          />
        </div>

        {/* Filters + Export */}
        <div className="flex flex-wrap items-center gap-2">
          {/* SSC Type — filter icon fused into the left of the select */}
          <div className="flex h-10 items-center rounded-2xl border border-border bg-background overflow-hidden">
            <div className="flex items-center justify-center px-3 border-r border-border h-full bg-background">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 text-muted-foreground"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
            </div>
            <select
              value={sscType}
              onChange={(e) =>
                onSSCTypeChange(e.target.value as SSCType | "ALL")
              }
              className="h-full bg-background px-3 text-sm outline-none border-none appearance-none pr-8 cursor-pointer text-foreground"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
                backgroundRepeat: "no-repeat",
                backgroundPosition: "right 10px center",
              }}
            >
              <option value="ALL">All SSC Types</option>
              <option value="TSSC">TSSC</option>
              <option value="CSSC">CSSC</option>
              <option value="ITSSC">ITSSC</option>
            </select>
          </div>

          {/* Status filter */}
          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-10 rounded-2xl border border-border bg-background px-3 text-sm outline-none focus:border-ring appearance-none pr-8 cursor-pointer"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
              backgroundRepeat: "no-repeat",
              backgroundPosition: "right 10px center",
            }}
          >
            <option value="ALL">All statuses</option>
            <option value="Yet to Start">Yet to Start</option>
            <option value="In Process">In Process</option>
            <option value="Hold">Hold</option>
          </select>

          {/* Export buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <ExportButton
              sscType={sscType}
              status={status}
              q={query}
              variant="dashboard"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
