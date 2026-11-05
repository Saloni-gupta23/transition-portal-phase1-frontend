// components/project-detail/TeamAndDates.tsx
import { Card, CardHeader } from "@/components/ui-kit";
import { responsibleSscLabel } from "@/lib/utils";
import { makeInitials, fmtDate } from "./utils";

interface TeamAndDatesProps {
  sscType: string;
  responsibleSSC: string;
  responsibleHQ: string;
  plannedStart: string;
  goLivePlanned: string;
  showKeyDates?: boolean; // if false, only Team card is shown
}

export function TeamAndDates({
  sscType,
  responsibleSSC,
  responsibleHQ,
  plannedStart,
  goLivePlanned,
  showKeyDates = true,
}: TeamAndDatesProps) {
  return (
    <div className={`grid gap-4 ${showKeyDates ? "lg:grid-cols-2" : ""}`}>
      {/* Team — always visible */}
      <Card>
        <CardHeader title="Team" />
        <div className="grid gap-3 p-5 sm:grid-cols-2">
          <Person
            label={responsibleSscLabel(sscType)}
            name={responsibleSSC}
            initials={makeInitials(responsibleSSC)}
          />
          <Person
            label="Responsible HQ"
            name={responsibleHQ}
            initials={makeInitials(responsibleHQ)}
          />
        </div>
      </Card>

      {/* Key Dates — TRANSITION_OWNER only */}
      {showKeyDates && (
        <Card>
          <CardHeader title="Key Dates" />
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            <DateBox label="Planned Start" date={fmtDate(plannedStart)} />
            <DateBox label="Go live Planned date" date={fmtDate(goLivePlanned)} />
          </div>
        </Card>
      )}
    </div>
  );
}

function Person({
  label,
  name,
  initials,
}: {
  label: string;
  name: string;
  initials: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-hero text-xs font-semibold text-brand-foreground">
          {initials}
        </div>
        <div className="font-semibold">{name || "—"}</div>
      </div>
    </div>
  );
}

function DateBox({ label, date }: { label: string; date: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-2 text-sm font-semibold">{date || "—"}</div>
    </div>
  );
}
