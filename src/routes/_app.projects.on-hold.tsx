// routes/_app.projects.on-hold.tsx
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth, canEdit, canUpdateTransition } from "@/lib/auth";
import { useOnHoldTransitions } from "@/hooks/useOnHoldTransitions";
import { OnHoldTable } from "@/components/on-hold/OnHoldTable";

export const Route = createFileRoute("/_app/projects/on-hold")({
  component: OnHoldPage,
});

function OnHoldPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (user?.role === "VIEWER") navigate({ to: "/projects", replace: true });
  }, [user, navigate]);
  const canActivate = canEdit(user?.role);
  const canUpdate = canUpdateTransition(user?.role);
  const canCancel = !!user && user.role !== "VIEWER";
  const canArchive = user?.role === "TRANSITION_OWNER";

  const [search, setSearch] = useState("");

  const {
    transitions,
    loading,
    activating,
    cancelling,
    archiving,
    error,
    activate,
    cancel,
    archive,
  } = useOnHoldTransitions();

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
      {/* Toolbar — matches active dashboard style */}
      <div className="border-b border-border px-4 py-3 md:px-6">
        <div className="flex items-center gap-3">
          <div className="relative w-full sm:max-w-xs">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search on-hold transitions…"
              className="h-10 w-full rounded-2xl border border-border bg-background pl-4 pr-4 text-sm outline-none ring-ring/30 focus:border-ring focus:ring-2"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="mx-4 mt-4 rounded-lg border border-rag-red/30 bg-rag-red/10 px-4 py-2 text-sm text-rag-red md:mx-6">
          {error}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-brand" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
          <p className="text-sm font-medium">No on-hold transitions.</p>
          <p className="mt-1 text-xs">
            Transitions with status "Hold" will appear here.
          </p>
        </div>
      ) : (
        <OnHoldTable
          transitions={filtered}
          canEdit={canUpdate}
          canArchive={canArchive}
          canActivate={canActivate}
          canCancel={canCancel}
          activating={activating}
          cancelling={cancelling}
          archiving={archiving}
          onActivate={activate}
          onCancel={cancel}
          onArchive={archive}
        />
      )}
    </div>
  );
}
