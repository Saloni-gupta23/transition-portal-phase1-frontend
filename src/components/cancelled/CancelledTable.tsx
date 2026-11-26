// components/cancelled/CancelledTable.tsx
import { DOI_STAGES } from "@/data/doiData";
import type { ApiTransition } from "@/services/transitionService";
import { CancelledRow } from "./CancelledRow";
import { StickyScrollX } from "@/components/StickyScrollX";

const TH =
  "border-r border-white/10 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap";
const TH_CTR =
  "border-r border-white/10 px-3 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap";

interface CancelledTableProps {
  transitions: ApiTransition[];
  canUpdate: boolean;
  canArchive: boolean;
  canActivate: boolean;
  activating: number | null;
  archiving: number | null;
  onActivate: (id: number) => void;
  onArchive: (id: number) => void;
}

export function CancelledTable({
  transitions,
  canUpdate,
  canArchive,
  canActivate,
  activating,
  archiving,
  onActivate,
  onArchive,
}: CancelledTableProps) {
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
            {canArchive && (
              <th className="w-[54px] border-l border-white/10 px-3 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.06em]">
                Arc.
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {transitions.map((t, index) => (
            <CancelledRow
              key={t.id}
              transition={t}
              index={index}
              canUpdate={canUpdate}
              canArchive={canArchive}
              canActivate={canActivate}
              activating={activating}
              archiving={archiving}
              onActivate={onActivate}
              onArchive={onArchive}
            />
          ))}
        </tbody>
      </table>
    </StickyScrollX>
  );
}
