// components/cancelled/CancelledRow.tsx
import { Link } from "@tanstack/react-router";
import { Archive, BarChart2, Loader2, PlayCircle } from "lucide-react";
import { DOI_STAGES } from "@/data/doiData";
import type { ApiTransition } from "@/services/transitionService";
import { formatDMYOrDash } from "@/lib/dateFormat";

const TD =
  "border-r border-border px-3 py-2.5 text-[13px] text-foreground align-middle";
const TD_CTR =
  "border-r border-border px-3 py-2.5 text-[13px] text-foreground align-middle text-center";

export const formatDate = formatDMYOrDash;

function DoiBadge({ active, done }: { active: boolean; done: boolean }) {
  return (
    <span
      className={[
        "inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-semibold border",
        active
          ? "border-brand/30 bg-brand-soft text-brand-deep"
          : done
            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
            : "border-border bg-muted text-muted-foreground",
      ].join(" ")}
    >
      {done ? "Done" : active ? "Current" : "Open"}
    </span>
  );
}

function Cell({
  value,
  id,
  canUpdate,
}: {
  value?: string | number | null;
  id: string;
  canUpdate: boolean;
}) {
  return (
    <td className={TD}>
      {canUpdate ? (
        <Link
          to="/projects/$id/update"
          params={{ id }}
          className="block max-w-[160px] truncate hover:text-brand transition-colors cursor-pointer"
          title={String(value ?? "")}
        >
          {value || "—"}
        </Link>
      ) : (
        <span className="block max-w-[160px] truncate">{value || "—"}</span>
      )}
    </td>
  );
}

interface CancelledRowProps {
  transition: ApiTransition;
  index: number;
  canUpdate: boolean;
  canArchive: boolean;
  canActivate: boolean;
  activating: number | null;
  archiving: number | null;
  onActivate: (id: number) => void;
  onArchive: (id: number) => void;
}

export function CancelledRow({
  transition: t,
  index,
  canUpdate,
  canArchive,
  canActivate,
  activating,
  archiving,
  onActivate,
  onArchive,
}: CancelledRowProps) {
  const currentDOI = t.current_doi ?? 1;
  const id = String(t.id);

  return (
    <tr className="border-b border-border bg-red-100/60 align-middle transition-colors hover:bg-red-100/80">
      <td className={`${TD_CTR} font-medium text-muted-foreground`}>
        {index + 1}
      </td>
      <Cell value={t.ssc_type} id={id} canUpdate={canUpdate} />
      <Cell value={t.unit} id={id} canUpdate={canUpdate} />
      <Cell value={t.vertical} id={id} canUpdate={canUpdate} />
      <Cell value={t.service_area} id={id} canUpdate={canUpdate} />
      <Cell value={t.job_position} id={id} canUpdate={canUpdate} />
      <Cell value={t.owner_name} id={id} canUpdate={canUpdate} />
      <Cell value={t.responsible_hq_name} id={id} canUpdate={canUpdate} />
      <td className={TD_CTR}>
        {t.required_fte != null && t.required_fte !== 0 ? t.required_fte : "—"}
      </td>
      <td className={TD}>{t.capacity_type || "—"}</td>
      <td className={`${TD_CTR} whitespace-nowrap`}>
        {formatDate(t.planned_start_date)}
      </td>
      <td className={`${TD_CTR} whitespace-nowrap`}>
        {formatDate(t.go_live_planned_date)}
      </td>
      {DOI_STAGES.map((s) => (
        <td
          key={s.key}
          className="border-r border-border px-1.5 py-2.5 text-center"
        >
          {canUpdate ? (
            <Link to="/projects/$id/update" params={{ id }}>
              <DoiBadge
                active={currentDOI === s.stage}
                done={currentDOI > s.stage}
              />
            </Link>
          ) : (
            <DoiBadge
              active={currentDOI === s.stage}
              done={currentDOI > s.stage}
            />
          )}
        </td>
      ))}
      {/* DOI in Progress */}
      <td className={`${TD_CTR} whitespace-nowrap font-semibold`}>
        DOI-{currentDOI}
      </td>
      {/* Status — always red for cancelled */}
      <td className={TD_CTR}>
        <span
          className="inline-block h-5 w-5 rounded-full border shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
          style={{ backgroundColor: "#ef4444", borderColor: "#dc2626" }}
          aria-label="Cancelled"
          title="Cancelled"
        />
      </td>
      {/* Gantt */}
      <td className={TD_CTR}>
        <Link
          to="/projects/$id"
          params={{ id }}
          className="inline-flex items-center justify-center rounded-md p-1 text-brand transition-colors hover:bg-brand-soft"
          title="View Gantt chart"
        >
          <BarChart2 className="h-3.5 w-3.5" />
        </Link>
      </td>
      {/* Activate */}
      {canActivate && (
        <td className="border-r border-border px-2 py-2.5 text-center align-middle">
          <button
            type="button"
            onClick={() => onActivate(t.id)}
            disabled={activating === t.id}
            className="inline-flex items-center gap-1 rounded-md border border-brand/30 bg-brand-soft px-2 py-1 text-[11px] font-semibold text-brand-deep transition-colors hover:bg-brand hover:text-white disabled:opacity-50"
            title="Move to active dashboard"
          >
            {activating === t.id ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <PlayCircle className="h-3 w-3" />
            )}
            Activate
          </button>
        </td>
      )}
      {/* Archive */}
      {canArchive && (
        <td className="border-l border-border px-3 py-2.5 text-center align-middle">
          <button
            type="button"
            onClick={() => onArchive(t.id)}
            disabled={archiving === t.id}
            className="inline-flex items-center justify-center rounded-md p-1 text-muted-foreground transition-colors hover:bg-rag-amber/10 hover:text-rag-amber disabled:opacity-50"
            title="Archive transition"
          >
            {archiving === t.id ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Archive className="h-3.5 w-3.5" />
            )}
          </button>
        </td>
      )}
    </tr>
  );
}
