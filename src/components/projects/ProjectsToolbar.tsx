// components/projects/ProjectToolbar.tsx
import { useState, useRef, useEffect } from "react";
import {
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Clock,
  CheckCircle2,
} from "lucide-react";
import type { SSCType } from "@/data/mock";
import { ExportButton } from "@/components/ExportButton";
import { cn } from "@/lib/utils";

export type SortOption =
  | "newest_first"
  | "oldest_first"
  | "updated_recent"
  | "updated_oldest";

const SORT_OPTIONS: Array<{
  value: SortOption;
  label: string;
  icon: React.ReactNode;
  group: string;
}> = [
  {
    value: "newest_first",
    label: "Newest first",
    icon: <ArrowDown className="h-3.5 w-3.5" />,
    group: "Created",
  },
  {
    value: "oldest_first",
    label: "Oldest first",
    icon: <ArrowUp className="h-3.5 w-3.5" />,
    group: "Created",
  },
  {
    value: "updated_recent",
    label: "Recently updated",
    icon: <Clock className="h-3.5 w-3.5" />,
    group: "Updated",
  },
  {
    value: "updated_oldest",
    label: "Least recently updated",
    icon: <Clock className="h-3.5 w-3.5" />,
    group: "Updated",
  },
];

const SORT_LABEL: Record<SortOption, string> = {
  newest_first: "Newest first",
  oldest_first: "Oldest first",
  updated_recent: "Recently updated",
  updated_oldest: "Least recently updated",
};

interface ProjectsToolbarProps {
  query: string;
  onQueryChange: (value: string) => void;
  sscType: SSCType | "ALL";
  onSSCTypeChange: (value: SSCType | "ALL") => void;
  status: string;
  onStatusChange: (value: string) => void;
  sort: SortOption;
  onSortChange: (value: SortOption) => void;
  lockedSSC?: string | null; // if set, user can only see their own SSC
}

export function ProjectsToolbar({
  query,
  onQueryChange,
  sscType,
  onSSCTypeChange,
  status,
  onStatusChange,
  sort,
  onSortChange,
  lockedSSC,
}: ProjectsToolbarProps) {
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const groups = [...new Set(SORT_OPTIONS.map((o) => o.group))];
  const isDefault = sort === "newest_first";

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

        {/* Filters + Sort + Export */}
        <div className="flex flex-wrap items-center gap-2">
          {/* SSC Type — dropdown for global roles, locked label for scoped roles */}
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
            {lockedSSC ? (
              <span className="h-full flex items-center px-3 text-sm font-medium text-foreground select-none">
                {lockedSSC}
              </span>
            ) : (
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
            )}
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
            <option value="Cancelled">Cancelled</option>
            <option value="Completed">Completed</option>
          </select>

          {/* Sort button */}
          <div ref={sortRef} className="relative">
            <button
              type="button"
              onClick={() => setSortOpen((o) => !o)}
              className={cn(
                "flex h-10 items-center gap-2 rounded-2xl border px-3 text-sm transition-colors",
                sortOpen
                  ? "border-ring bg-brand-soft text-brand-deep"
                  : isDefault
                    ? "border-border bg-background text-foreground hover:border-ring/50"
                    : "border-brand/40 bg-brand-soft text-brand-deep"
              )}
            >
              <ArrowUpDown className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline max-w-[120px] truncate text-xs font-medium">
                {isDefault ? "Sort" : SORT_LABEL[sort]}
              </span>
              {!isDefault && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[9px] font-bold text-white">
                  1
                </span>
              )}
            </button>

            {/* Sort dropdown */}
            {sortOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-card shadow-elevated animate-fade-in">
                <div className="px-3 py-2 border-b border-border">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Sort transitions
                  </p>
                </div>
                <div className="py-1">
                  {groups.map((group) => (
                    <div key={group}>
                      <div className="px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60">
                        {group}
                      </div>
                      {SORT_OPTIONS.filter((o) => o.group === group).map(
                        (option) => {
                          const selected = sort === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => {
                                onSortChange(option.value);
                                setSortOpen(false);
                              }}
                              className={cn(
                                "flex w-full items-center gap-2.5 px-3 py-2 text-sm transition-colors",
                                selected
                                  ? "bg-brand-soft text-brand-deep font-medium"
                                  : "text-foreground hover:bg-muted/60"
                              )}
                            >
                              <span
                                className={cn(
                                  "shrink-0",
                                  selected
                                    ? "text-brand"
                                    : "text-muted-foreground"
                                )}
                              >
                                {option.icon}
                              </span>
                              <span className="flex-1 text-left">
                                {option.label}
                              </span>
                              {selected && (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-brand" />
                              )}
                            </button>
                          );
                        }
                      )}
                    </div>
                  ))}
                </div>
                {!isDefault && (
                  <div className="border-t border-border px-3 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSortChange("newest_first");
                        setSortOpen(false);
                      }}
                      className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                    >
                      ✕ Reset to default
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Export */}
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
