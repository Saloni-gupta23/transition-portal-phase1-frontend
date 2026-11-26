// components/on-hold/OnHoldRow.tsx
import { Link } from "@tanstack/react-router";
import { Archive, BarChart2, Loader2, PlayCircle, XCircle } from "lucide-react";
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
  center,
  noWrap,
  editable,
}: {
  value?: string | number | null;
  id: string;
  center?: boolean;
  noWrap?: boolean;
  editable: boolean;
}) {
  return (
    <td
      className={`${center ? TD_CTR : TD} ${noWrap ? "whitespace-nowrap" : ""}`}
    >
      {editable ? (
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

interface OnHoldRowProps {
  transition: ApiTransition;
  index: number;
  canEdit: boolean;
  canArchive: boolean;
  canActivate: boolean;
  canCancel: boolean;
  activating: number | null;
  cancelling: number | null;
  archiving: number | null;
  onActivate: (id: number) => void;
  onCancel: (id: number) => void;
  onArchive: (id: number) => void;
}

export function OnHoldRow({
  transition: t,
  index,
  canEdit,
  canArchive,
  canActivate,
  canCancel,
  activating,
  cancelling,
  archiving,
  onActivate,
  onCancel,
  onArchive,
}: OnHoldRowProps) {
  const currentDOI = t.current_doi ?? 1;
  const id = String(t.id);

  return (
    <tr className="border-b border-border bg-amber-50/60 align-middle transition-colors hover:bg-amber-100/50">
      <td className={`${TD_CTR} font-medium text-muted-foreground`}>
        {index + 1}
      </td>

      <Cell value={t.ssc_type} id={id} editable={canEdit} />
      <Cell value={t.unit} id={id} editable={canEdit} />
      <Cell value={t.vertical} id={id} editable={canEdit} />
      <Cell value={t.service_area} id={id} editable={canEdit} />
      <Cell value={t.job_position} id={id} editable={canEdit} />
      <Cell value={t.owner_name} id={id} editable={canEdit} />
      <Cell value={t.responsible_hq_name} id={id} editable={canEdit} />
      <Cell
        value={
          t.required_fte != null && t.required_fte !== 0 ? t.required_fte : "—"
        }
        id={id}
        center
        noWrap
        editable={canEdit}
      />
      <Cell value={t.capacity_type} id={id} editable={canEdit} />
      <Cell
        value={formatDate(t.planned_start_date)}
        id={id}
        center
        noWrap
        editable={canEdit}
      />
      <Cell
        value={formatDate(t.go_live_planned_date)}
        id={id}
        center
        editable={canEdit}
      />

      {/* DOI stage badges */}
      {DOI_STAGES.map((s) => {
        const active = currentDOI === s.stage;
        const done = currentDOI > s.stage;
        return (
          <td
            key={s.key}
            className="border-r border-border px-1.5 py-2.5 text-center"
          >
            {canEdit ? (
              <Link to="/projects/$id/update" params={{ id }}>
                <DoiBadge active={active} done={done} />
              </Link>
            ) : (
              <DoiBadge active={active} done={done} />
            )}
          </td>
        );
      })}

      {/* DOI in Progress */}
      <td className={`${TD_CTR} whitespace-nowrap font-semibold`}>
        DOI-{currentDOI}
      </td>

      {/* Status — always yellow circle for on-hold */}
      <td className={TD_CTR}>
        <span
          className="inline-block h-5 w-5 rounded-full border shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
          style={{ backgroundColor: "#f3af12", borderColor: "#e29f0c" }}
          aria-label="On Hold"
          title="On Hold"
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

      {canCancel && (
        <td className="border-r border-border px-2 py-2.5 text-center align-middle">
          <button
            type="button"
            onClick={() => onCancel(t.id)}
            disabled={cancelling === t.id}
            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50"
            title="Cancel transition"
            aria-label="Cancel transition"
          >
            {cancelling === t.id ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <XCircle className="h-3 w-3" />
            )}
            Cancel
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
