// src/components/projects/ProjectRow.tsx - FINAL - PURA CODE
import { Link } from "@tanstack/react-router";
import { Archive, BarChart2, PauseCircle, XCircle } from "lucide-react";
import { DOI_STAGES } from "@/data/doiData";
import { StatusDot } from "@/components/projects/StatusDot";
import { ClickCell } from "@/components/projects/ClickCell";
import { DoiBadgeCell, WorkflowCell } from "@/components/projects/TickCell";
import type { RagValue } from "@/components/projects/RagColorPopup";
import type { Project } from "@/data/mock";
import type { getStagePageData } from "@/data/doiStageData";
import type { DOIColumn } from "@/components/projects/projects.constants";
import { DOI_COLUMNS } from "@/components/projects/projects.constants";
import { formatDMY } from "@/lib/dateFormat";
import { getRunningStatusOptions } from "@/lib/runningStatus";

const TD = "border-r border-border px-3 py-3.5 text-[13px] text-foreground align-middle";
const TD_CTR = "border-r border-border px-3 py-3.5 text-[13px] text-foreground align-middle text-center";
const DOI_DATE_BG = "#e8f6f7";
const DOI_WF_BG = "#f0fafa";
function formatDate(value?: string | number | null) {
  if (value === undefined || value === null || value === "") return null;
  return formatDMY(String(value));
}
function pick(project: any, ...keys: string[]) {
  const seen = new Set<any>();
  const search = (obj: any): string => {
    if (!obj || typeof obj !== "object" || seen.has(obj)) return "";
    seen.add(obj);
    for (const k of keys) {
      const v = obj[k];
      if (v !== undefined && v !== null && String(v).trim() !== "") return String(v);
    }
    if (Array.isArray(obj.parameters)) {
      for (const item of obj.parameters) {
        if (item && typeof item === "object") {
          const k = String(item.key ?? item.name ?? item.field ?? item.parameter ?? "");
          if (keys.includes(k) || keys.some((x) => x.toLowerCase() === k.toLowerCase())) {
            const v = item.value ?? item.val;
            if (v !== undefined && v !== null && String(v).trim() !== "") return String(v);
          }
        }
      }
    }
    for (const v of Object.values(obj)) {
      if (v && typeof v === "object") {
        const r = search(v);
        if (r) return r;
      }
    }
    return "";
  };
  return search(project);
}

interface ProjectRowProps {
  project: Project; index: number; expandedIndex: number; activeStage: DOIColumn | null; activeStageData: ReturnType<typeof getStagePageData>; canArchive: boolean; canCancel: boolean; canUpdate: boolean; isViewer?: boolean;
  onArchive: (projectId: string) => void; onCancel: (projectId: string, previousStatus: string) => void; onHold: (projectId: string, previousStatus: string) => void;
  isWorkPackageChecked: (projectId: string, stageKey: string, wpId: number) => boolean;
  getWorkflowDates: (projectId: string, stageKey: string, wpId: number) => { startDate: string; endDate: string };
  getWorkflowTickColor: (projectId: string, stageKey: string, wpId: number) => RagValue;
  getDoiBadgeColor: (projectId: string, stageKey: string) => RagValue;
  getDoiInProgress: (projectId: string, fallback: number) => number;
  getTransitionRagStatus: (projectId: string) => RagValue;
  onToggleWorkPackage: (projectId: string, stageKey: string, wpId: number) => void;
  onWorkflowDatesUpdated: (projectId: string, stageKey: string, wpId: number, start: string, end: string) => void;
  onSetWorkflowTickColor: (projectId: string, stageKey: string, wpId: number, color: RagValue) => void;
  onSetDoiBadgeColor: (projectId: string, stageKey: string, color: RagValue) => void;
  onYearChange: (projectId: string, year: string) => void; onRunningStatusChange: (projectId: string, status: string) => void; onSetTransitionRag: (projectId: string, color: RagValue) => void;
}

export function ProjectRow({ project, index, expandedIndex, activeStage, activeStageData, canArchive, canCancel, canUpdate, isViewer = false, onArchive, onCancel, onHold, isWorkPackageChecked, getWorkflowDates, getWorkflowTickColor, getDoiBadgeColor, getDoiInProgress, getTransitionRagStatus, onToggleWorkPackage, onWorkflowDatesUpdated, onSetWorkflowTickColor, onSetDoiBadgeColor, onYearChange, onRunningStatusChange, onSetTransitionRag }: ProjectRowProps) {
  const goLivePlanned = pick(project, "goLivePlanned", "go_live_planned", "go_live_planned_date", "golive_planned", "goLiveDate", "go_live_date", "golive_date", "goLive", "go_live");
  const plannedStartYear = /^\d{4}(?=-)/.exec(project.plannedStart)?.[0] ?? "";
  const yearOptions = Array.from({ length: 7 }, (_, i) => String(2026 - i));
  if (plannedStartYear && !yearOptions.includes(plannedStartYear)) yearOptions.unshift(plannedStartYear);
  const ragStatus = getTransitionRagStatus(project.id);
  const runningStatusOptions = getRunningStatusOptions([project.overallStatus]);
  const isCancelled = project.overallStatus === "Cancelled";
  const isOnHold = project.overallStatus === "Hold";
  const responsibleSSC = pick(project, "owner_name", "responsibleSSC", "responsible_ssc", "resp_ssc", "respSSC", "responsibleSsc", "respSsc");
  const responsibleHQ = pick(project, "responsibleHQ", "responsible_hq", "resp_hq", "respHQ", "responsibleHq", "respHq");
  const requiredFTE = pick(project, "requiredFTE", "required_fte", "fte", "no_of_fte", "fte_count");
  const fteRelease = pick(project, "fteReleaseDate", "fte_release_date", "fteRelease", "fte_release");
  const startAsPerRelease = pick(project, "startDateAsPerRelease", "start_date_as_per_release", "startAsPerRelease");
  const agreementDate = pick(project, "agreementDateToHireByHQ", "agreement_date_to_hire_by_hq", "agreementDateToHire", "agreement_date_to_hire");
  const fteJoining = pick(project, "fteJoiningDate", "fte_joining_date", "fteJoining", "fte_joining");
  const candidateName = pick(project, "candidateName", "candidate_name", "candidate");
  const hiringInline = pick(project, "hiringInlineWithHQRequirement", "hiring_inline_with_hq_requirement", "hiringInline", "hiring_inline");
  const getStageStartEnd = (stageKey: string) => {
    if (!activeStageData) return { start: null, end: null };
    const wps = activeStageData.workPackages;
    if (!wps.length) return { start: null, end: null };
    const firstWf = getWorkflowDates(project.id, stageKey, wps[0].id);
    const stageStart = firstWf.startDate || null;
    const endDates = wps.map((wp) => getWorkflowDates(project.id, stageKey, wp.id).endDate).filter(Boolean);
    const stageEnd = endDates.length ? endDates.reduce((max, d) => (d > max ? d : max)) : null;
    return { start: stageStart, end: stageEnd };
  };
  return (
    <tr className={`border-b border-border align-middle transition-colors hover:bg-muted/20 ${isCancelled ? "bg-red-50/40" : "bg-card"}`}>
      <td className={`${TD_CTR} font-medium text-muted-foreground`}>{index + 1}</td>
      <ClickCell value={project.unit} projectId={project.id} className={TD} isViewer={!canUpdate} />
      <ClickCell value={project.sscType} projectId={project.id} className={TD} isViewer={!canUpdate} />
      <ClickCell value={project.vertical} projectId={project.id} className={TD} isViewer={!canUpdate} />
      <ClickCell value={project.serviceArea} projectId={project.id} className={TD} isViewer={!canUpdate} />
      <ClickCell value={project.jobPosition} projectId={project.id} className={TD} isViewer={!canUpdate} />
      <ClickCell value={responsibleSSC || "—"} projectId={project.id} className={TD} isViewer={!canUpdate} />
      <ClickCell value={responsibleHQ || "—"} projectId={project.id} className={TD} isViewer={!canUpdate} />
      <ClickCell value={requiredFTE || "—"} projectId={project.id} className={TD_CTR} isViewer={!canUpdate} />
      <ClickCell value={project.capacityType} projectId={project.id} className={TD} isViewer={!canUpdate} />
      <ClickCell value={formatDate(project.plannedStart) ?? "—"} projectId={project.id} className={`${TD_CTR} whitespace-nowrap`} isViewer={!canUpdate} />
      <ClickCell value={formatDate(fteRelease) ?? "—"} projectId={project.id} className={TD_CTR} isViewer={!canUpdate} />
      <ClickCell value={formatDate(startAsPerRelease) ?? "—"} projectId={project.id} className={TD_CTR} isViewer={!canUpdate} />
      <ClickCell value={formatDate(agreementDate) ?? agreementDate ?? "—"} projectId={project.id} className={TD_CTR} isViewer={!canUpdate} />
      <ClickCell value={formatDate(fteJoining) ?? "—"} projectId={project.id} className={TD_CTR} isViewer={!canUpdate} />
      <ClickCell value={candidateName || "—"} projectId={project.id} className={TD_CTR} isViewer={!canUpdate} />
      <ClickCell value={hiringInline || "—"} projectId={project.id} className={TD_CTR} isViewer={!canUpdate} />
      <td className={TD_CTR} onClick={(e) => e.stopPropagation()}>
        <select aria-label={`Running status for transition ${project.transitionCode || project.id}`} value={project.overallStatus} onChange={(e) => onRunningStatusChange(project.id, e.target.value)} disabled={!canUpdate} className="max-w-[160px] rounded border border-border bg-background px-2 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-70">
          {runningStatusOptions.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
      </td>
      <ClickCell value={formatDate(goLivePlanned) ?? goLivePlanned ?? "—"} projectId={project.id} className={`${TD_CTR} whitespace-nowrap`} isViewer={!canUpdate} />
      {DOI_COLUMNS.map((stage, indexInLoop) => {
        const insertBeforeThis = expandedIndex === indexInLoop;
        return [
          ...(insertBeforeThis && activeStage && activeStageData ? (() => {
            const { start: stageStart, end: stageEnd } = getStageStartEnd(activeStage.key);
            return [
              <td key={`es-${project.id}-${activeStage.key}`} className="min-w-[100px] border-r border-border/30 px-3 py-3.5 text-center align-middle" style={{ backgroundColor: DOI_DATE_BG }}>{formatDate(stageStart) ? <span className="text-[13px] font-semibold text-[#0a7c86]">{formatDate(stageStart)}</span> : <span className="text-[12px] text-muted-foreground/40 italic">—</span>}</td>,
              <td key={`ee-${project.id}-${activeStage.key}`} className="min-w-[100px] border-r border-border/30 px-3 py-3.5 text-center align-middle" style={{ backgroundColor: DOI_DATE_BG }}>{formatDate(stageEnd) ? <span className="text-[13px] font-semibold text-[#0a7c86]">{formatDate(stageEnd)}</span> : <span className="text-[12px] text-muted-foreground/40 italic">—</span>}</td>,
              ...activeStageData.workPackages.map((wp) => (
                <td key={`${project.id}-${activeStage.key}-${wp.id}`} className="min-w-[160px] border-r border-border/20 px-3 py-3.5 text-center align-middle" style={{ backgroundColor: DOI_WF_BG }} onClick={(e) => e.stopPropagation()}><WorkflowCell checked={isWorkPackageChecked(project.id, activeStage.key, wp.id)} tickColor={getWorkflowTickColor(project.id, activeStage.key, wp.id)} editable={!isViewer && canUpdate} onSetColor={(color) => onSetWorkflowTickColor(project.id, activeStage.key, wp.id, color)} /></td>
              )),
            ];
          })() : []),
          <td key={`doi-${project.id}-${stage.key}`} className="border-r border-border px-1.5 py-3.5 text-center align-middle" onClick={(e) => e.stopPropagation()}>
            {(() => { const stageDef = DOI_STAGES.find((s) => s.key === stage.key); const stageWorkflows = stageDef?.workflows ?? []; const allTicked = stageWorkflows.length > 0 && stageWorkflows.every((wf) => isWorkPackageChecked(project.id, stage.key, wf.id)); return <DoiBadgeCell checked={allTicked} badgeColor={getDoiBadgeColor(project.id, stage.key)} editable={!isViewer && canUpdate} onSetColor={(color) => onSetDoiBadgeColor(project.id, stage.key, color)} />; })()}
          </td>,
        ];
      })}
      <td className={`${TD_CTR} whitespace-nowrap font-semibold`}>DOI-{getDoiInProgress(project.id, project.currentDOI)}</td>
      <td className={TD_CTR} onClick={(e) => e.stopPropagation()}>
        <select aria-label={`Year from planned start for transition ${project.transitionCode || project.id}`} value={plannedStartYear} onChange={(e) => onYearChange(project.id, e.target.value)} disabled={!canUpdate} className="rounded border border-border bg-background px-2 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-70"><option value="">—</option>{yearOptions.map((y) => (<option key={y} value={y}>{y}</option>))}</select>
      </td>
      <td className="border-r border-border px-3 py-3.5 text-center align-middle"><StatusDot ragStatus={ragStatus} editable={!isViewer && canUpdate} onSetRag={(color) => onSetTransitionRag(project.id, color)} /></td>
      <td className="border-r border-border px-3 py-3.5 text-center align-middle"><Link to="/projects/$id" params={{ id: project.id }} className="inline-flex items-center justify-center rounded-md p-1 text-brand transition-colors hover:bg-brand-soft" title="View Gantt chart"><BarChart2 className="h-3.5 w-3.5" /></Link></td>
      {canCancel && (<td className="border-r border-border px-3 py-3.5 text-center align-middle">{!isCancelled ? <button type="button" onClick={() => onCancel(project.id, project.overallStatus)} className="inline-flex items-center justify-center rounded-md p-1 text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-500" title="Cancel transition"><XCircle className="h-3.5 w-3.5" /></button> : <span className="text-[10px] font-semibold text-red-400">Cancelled</span>}</td>)}
      {canCancel && (<td className="border-r border-border px-3 py-3.5 text-center align-middle">{isOnHold ? <span className="text-[10px] font-semibold text-amber-600">Paused</span> : isCancelled ? <span className="text-muted-foreground/30">—</span> : <button type="button" onClick={() => onHold(project.id, project.overallStatus)} className="inline-flex items-center justify-center rounded-md p-1 text-muted-foreground transition-colors hover:bg-amber-50 hover:text-amber-600" title="Pause transition" aria-label="Pause transition"><PauseCircle className="h-3.5 w-3.5" /></button>}</td>)}
      {!isViewer && (<td className="border-l border-border px-3 py-3.5 text-center align-middle">{canArchive ? <button type="button" onClick={() => onArchive(project.id)} className="inline-flex items-center justify-center rounded-md p-1 text-muted-foreground transition-colors hover:bg-rag-amber/10 hover:text-rag-amber" title="Archive transition"><Archive className="h-3.5 w-3.5" /></button> : <span className="text-muted-foreground/30">—</span>}</td>)}
    </tr>
  );
}