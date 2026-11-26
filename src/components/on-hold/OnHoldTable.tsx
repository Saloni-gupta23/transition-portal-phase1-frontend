// components/on-hold/OnHoldTable.tsx
import { DOI_STAGES } from "@/data/doiData";
import type { ApiTransition } from "@/services/transitionService";
import { OnHoldRow } from "./OnHoldRow";
import { StickyScrollX } from "@/components/StickyScrollX";

const TH =
  "border-r border-white/10 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap";
const TH_CTR =
  "border-r border-white/10 px-3 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap";

interface OnHoldTableProps {
  transitions: ApiTransition[];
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

export function OnHoldTable({
  transitions,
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
}: OnHoldTableProps) {
  return (
    <StickyScrollX>
      <table
        className="w-full border-collapse"
        style={{
          fontFamily: "'Roboto', system-ui, -apple-system, sans-serif",
          fontSize: 13,
          tableLayout: "auto",
        }}
      >
        <thead>
          <tr className="bg-[#0a7c86] text-white">
            <th className={`${TH_CTR} w-[44px]`}>No.</th>
            <th className={`${TH}    w-[72px]`}>Function</th>
            <th className={`${TH}    w-[64px]`}>Unit</th>
            <th className={`${TH}    w-[76px]`}>Vertical</th>
            <th className={`${TH}    w-[180px]`}>Service Area</th>
            <th className={`${TH}    w-[120px]`}>Job Position</th>
            <th className={`${TH}    w-[110px]`}>Resp. SSC</th>
            <th className={`${TH}    w-[110px]`}>Resp. HQ</th>
            <th className={`${TH_CTR} w-[48px]`}>FTE</th>
            <th className={`${TH}    w-[100px]`}>Capacity</th>
            <th className={`${TH_CTR} w-[110px]`}>Start</th>
            <th className={`${TH_CTR} w-[140px]`}>Go live Planned date</th>

            {DOI_STAGES.map((s) => (
              <th key={s.key} className={`${TH_CTR} w-[76px]`}>
                DOI-{s.stage}
              </th>
            ))}

            <th className={`${TH_CTR} w-[100px]`}>DOI in Progress</th>
            <th className={`${TH_CTR} w-[80px]`}>Status</th>
            <th className={`${TH_CTR} w-[64px]`}>Gantt</th>

            {canActivate && <th className={`${TH_CTR} w-[90px]`}>Activate</th>}
            {canCancel && <th className={`${TH_CTR} w-[90px]`}>Cancel</th>}
            {canArchive && (
              <th className="w-[54px] border-l border-white/10 px-3 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.06em]">
                Arc.
              </th>
            )}
          </tr>
        </thead>

        <tbody>
          {transitions.map((t, index) => (
            <OnHoldRow
              key={t.id}
              transition={t}
              index={index}
              canEdit={canEdit}
              canArchive={canArchive}
              canActivate={canActivate}
              canCancel={canCancel}
              activating={activating}
              cancelling={cancelling}
              archiving={archiving}
              onActivate={onActivate}
              onCancel={onCancel}
              onArchive={onArchive}
            />
          ))}
        </tbody>
      </table>
    </StickyScrollX>
  );
}
