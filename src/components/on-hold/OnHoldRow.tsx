// components/on-hold/OnHoldRow.tsx
import { Link } from "@tanstack/react-router";
import { Archive, BarChart2, Loader2, PlayCircle } from "lucide-react";
import { DOI_STAGES } from "@/data/doiData";
import type { ApiTransition } from "@/services/transitionService";

const TD =
  "border-r border-border px-3 py-2.5 text-[13px] text-foreground align-middle";
const TD_CTR =
  "border-r border-border px-3 py-2.5 text-[13px] text-foreground align-middle text-center";

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const raw = value.includes("T") ? value.split("T")[0] : value;
  const parts = raw.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0].slice(2)}`;
  return raw;
}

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
}: {
  value?: string | number | null;
  id: string;
  center?: boolean;
}) {
  return (
    <td className={center ? TD_CTR : TD}>
      <Link
        to="/projects/$id/update"
        params={{ id }}
        className="block max-w-[160px] truncate hover:text-brand transition-colors cursor-pointer"
        title={String(value ?? "")}
      >
        {value || "—"}
      </Link>
    </td>
  );
}

interface OnHoldRowProps {
  transition: ApiTransition;
  index: number;
  canArchive: boolean;
  canActivate: boolean;
  activating: number | null;
  archiving: number | null;
  onActivate: (id: number) => void;
  onArchive: (id: number) => void;
}

export function OnHoldRow({
  transition: t,
  index,
  canArchive,
  canActivate,
  activating,
  archiving,
  onActivate,
  onArchive,
}: OnHoldRowProps) {
  const currentDOI = t.current_doi ?? 1;
  const id = String(t.id);

  return (
    <tr className="border-b border-border bg-card align-middle transition-colors hover:bg-muted/20">
      <td className={`${TD_CTR} font-medium text-muted-foreground`}>
        {index + 1}
      </td>

      <Cell value={t.ssc_type} id={id} />
      <Cell value={t.unit} id={id} />
      <Cell value={t.vertical} id={id} />
      <Cell value={t.service_area} id={id} />
      <Cell value={t.job_position} id={id} />
      <Cell value={t.owner_name} id={id} />
      <Cell value={t.responsible_hq_name} id={id} />
      <Cell
        value={
          t.required_fte != null && t.required_fte !== 0 ? t.required_fte : "—"
        }
        id={id}
        center
      />
      <Cell value={t.capacity_type} id={id} />
      <Cell value={formatDate(t.planned_start_date)} id={id} center />
      <Cell value={formatDate(t.planned_end_date)} id={id} center />

      {/* DOI stage badges */}
      {DOI_STAGES.map((s) => {
        const active = currentDOI === s.stage;
        const done = currentDOI > s.stage;
        return (
          <td
            key={s.key}
            className="border-r border-border px-1.5 py-2.5 text-center"
          >
            <Link to="/projects/$id/update" params={{ id }}>
              <DoiBadge active={active} done={done} />
            </Link>
          </td>
        );
      })}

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
