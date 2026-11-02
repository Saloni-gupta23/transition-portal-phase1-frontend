// routes/_app.projects.cancelled.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth, canEdit, canUpdateTransition } from "@/lib/auth";
import { useCancelledTransitions } from "@/hooks/useCancelledTransitions";
import { CancelledTable } from "@/components/cancelled/CancelledTable";

export const Route = createFileRoute("/_app/projects/cancelled")({
  component: CancelledPage,
});

function CancelledPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (user?.role === "VIEWER") navigate({ to: "/projects", replace: true });
  }, [user, navigate]);
  const canActivate = canEdit(user?.role);
  const canUpdate = canUpdateTransition(user?.role);
  const canArchive = user?.role === "TRANSITION_OWNER";
  const [search, setSearch] = useState("");

  const { transitions, loading, activating, archiving, activate, archive } =
    useCancelledTransitions();

  const filtered = transitions.filter((t) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.service_area?.toLowerCase().includes(q) ||
      t.transition_code?.toLowerCase().includes(q) ||
      t.unit?.toLowerCase().includes(q) ||
      t.vertical?.toLowerCase().includes(q) ||
      t.job_position?.toLowerCase().includes(q) ||
      t.ssc_type?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="overflow-hidden rounded-[24px] border border-border bg-card shadow-card">
      <div className="border-b border-border px-4 py-3 md:px-6">
        <div className="flex items-center gap-3">
          <div className="relative w-full sm:max-w-xs">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cancelled transitions…"
              className="h-10 w-full rounded-2xl border border-border bg-background pl-4 pr-4 text-sm outline-none ring-ring/30 focus:border-ring focus:ring-2"
            />
          </div>
        </div>
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-brand" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
          <p className="text-sm font-medium">No cancelled transitions.</p>
          <p className="mt-1 text-xs">
            Transitions with status "Cancelled" will appear here.
          </p>
        </div>
      ) : (
        <CancelledTable
          transitions={filtered}
          canUpdate={canUpdate}
          canArchive={canArchive}
          canActivate={canActivate}
          activating={activating}
          archiving={archiving}
          onActivate={activate}
          onArchive={archive}
        />
      )}
    </div>
  );
}
