import { Funnel, Search } from "lucide-react";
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

        {/* Filters + Export — wrap on small screens */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-background text-muted-foreground hover:bg-muted"
            aria-label="Filters"
            type="button"
          >
            <Funnel className="h-4 w-4" />
          </button>

          <select
            value={sscType}
            onChange={(e) => onSSCTypeChange(e.target.value as SSCType | "ALL")}
            className="h-10 rounded-2xl border border-border bg-background px-3 text-sm outline-none focus:border-ring"
          >
            <option value="ALL">All SSC Types</option>
            <option value="TSSC">TSSC</option>
            <option value="CSSC">CSSC</option>
            <option value="ITSSC">ITSSC</option>
          </select>

          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-10 rounded-2xl border border-border bg-background px-3 text-sm outline-none focus:border-ring"
          >
            <option value="ALL">All statuses</option>
            <option value="Yet to Start">Yet to Start</option>
            <option value="In Process">In Process</option>
            <option value="Hold">Hold</option>
            <option value="Cut Over">Cut Over</option>
          </select>

          {/* Export buttons — stack on mobile */}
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
