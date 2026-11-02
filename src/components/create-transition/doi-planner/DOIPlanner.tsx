import { useEffect, useMemo, useRef } from "react";
import { AlertCircle } from "lucide-react";
import { DOI_STAGES } from "@/data/doiData";
import { getStagePageData } from "@/data/doiStageData";
import { StageCard } from "./StageCard";
import { TimelineBar } from "./TimelineBar";
import type { DOIPlan, DOIStageDates } from "./types";
import type { RagValue } from "@/components/projects/RagColorPopup";
import { validateDOIPlan, type DOIDateError } from "./utils";

export type { DOIPlan, DOIStageDates };
export type { DOIDateError };

interface DOIPlannerProps {
  plan: DOIPlan;
  onChange: (plan: DOIPlan) => void;
  projectStart?: string;
  projectEnd?: string;
  /**
   * Show the DOI status circle on each stage card. Only meaningful once the
   * transition exists (update page) — the colour is saved to
   * doi_stages.badge_color and mirrored to the Gantt STATUS column.
   */
  showStatus?: boolean;
  /**
   * Fires whenever the plan's date ranges change. The pages use it to block
   * their save button — the API rejects an inverted range outright.
   */
  onDateErrorsChange?: (errors: DOIDateError[]) => void;
}

export function DOIPlanner({
  plan,
  onChange,
  projectStart,
  projectEnd,
  showStatus = false,
  onDateErrorsChange,
}: DOIPlannerProps) {
  // Auto-seed DOI-1 first workflow start from projectStart.
  //
  // Reads `plan` / `onChange` through refs: they are intentionally NOT
  // dependencies (the effect must fire only when projectStart changes), but
  // closing over them directly meant seeding from a stale plan.
  const planRef = useRef(plan);
  const onChangeRef = useRef(onChange);
  planRef.current = plan;
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!projectStart) return;
    const plan = planRef.current;
    const onChange = onChangeRef.current;
    const stage1Key = "strategic-planning";
    const current = plan[stage1Key];
    const workflows = getStagePageData(stage1Key)?.workPackages ?? [];
    if (workflows.length === 0) return;
    const firstId = workflows[0].id;
    const existingStart = current?.workflowDates?.[firstId]?.startDate;
    if (!existingStart) {
      onChange({
        ...plan,
        [stage1Key]: {
          startDate: projectStart,
          endDate: current?.endDate ?? "",
          checked: current?.checked ?? {},
          workflowDates: {
            ...(current?.workflowDates ?? {}),
            [firstId]: {
              startDate: projectStart,
              endDate: current?.workflowDates?.[firstId]?.endDate ?? "",
            },
          },
        },
      });
    }
  }, [projectStart]);

  // ── Date validation ───────────────────────────────────────────────────────
  const dateErrors = useMemo(() => validateDOIPlan(plan), [plan]);

  // Same ref trick as above: the callback identity is usually unstable
  // (inline arrow in the parent), so depending on it would loop.
  const onDateErrorsChangeRef = useRef(onDateErrorsChange);
  onDateErrorsChangeRef.current = onDateErrorsChange;

  useEffect(() => {
    onDateErrorsChangeRef.current?.(dateErrors);
  }, [dateErrors]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const toggleWorkflow = (stageKey: string, workflowId: number) => {
    const current = plan[stageKey] ?? {
      startDate: "",
      endDate: "",
      checked: {},
      workflowDates: {},
    };
    const wfd = current.workflowDates?.[workflowId];
    if (
      !(current.checked ?? {})[workflowId] &&
      !(wfd?.startDate && wfd?.endDate)
    )
      return;
    onChange({
      ...plan,
      [stageKey]: {
        ...current,
        checked: {
          ...(current.checked ?? {}),
          [workflowId]: !(current.checked ?? {})[workflowId],
        },
      },
    });
  };

  const setStageBadgeColor = (stageKey: string, color: RagValue) => {
    const current = plan[stageKey] ?? {
      startDate: "",
      endDate: "",
      checked: {},
      workflowDates: {},
    };
    onChange({ ...plan, [stageKey]: { ...current, badgeColor: color } });
  };

  const updateWorkflowDate = (
    stageKey: string,
    workflowId: number,
    field: "startDate" | "endDate",
    val: string,
    workflowIds: number[],
  ) => {
    const current = plan[stageKey] ?? {
      startDate: "",
      endDate: "",
      checked: {},
      workflowDates: {},
    };
    const existingDates = current.workflowDates ?? {};
    const newWfDates = {
      ...existingDates,
      [workflowId]: {
        startDate:
          field === "startDate"
            ? val
            : (existingDates[workflowId]?.startDate ?? ""),
        endDate:
          field === "endDate"
            ? val
            : (existingDates[workflowId]?.endDate ?? ""),
      },
    };

    // Derive stage-level dates from workflows
    const newStageStart = newWfDates[workflowIds[0]]?.startDate ?? "";
    const newStageEnd =
      workflowIds
        .map((id) => newWfDates[id]?.endDate)
        .filter(Boolean)
        .reduce((max: string, d: string) => (d > max ? d : max), "") ?? "";

    onChange({
      ...plan,
      [stageKey]: {
        ...current,
        startDate: newStageStart,
        endDate: newStageEnd,
        workflowDates: newWfDates,
      },
    });
  };

  // ── Timeline bar ──────────────────────────────────────────────────────────
  const allDates = DOI_STAGES.flatMap((s) => [
    plan[s.key]?.startDate,
    plan[s.key]?.endDate,
  ]).filter(Boolean) as string[];

  const minMs = allDates.length
    ? Math.min(...allDates.map((d) => new Date(d).getTime()))
    : null;
  const maxMs = allDates.length
    ? Math.max(...allDates.map((d) => new Date(d).getTime()))
    : null;
  const spanMs = minMs && maxMs ? maxMs - minMs || 1 : null;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {dateErrors.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-rag-red/30 bg-rag-red/5 px-4 py-3 text-sm text-rag-red">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">
              {dateErrors.length === 1
                ? "1 date range is invalid"
                : `${dateErrors.length} date ranges are invalid`}
              {" — an end date cannot be before its start date."}
            </p>
            <ul className="list-disc space-y-0.5 pl-4 text-[12px]">
              {dateErrors.map((err, i) => (
                <li
                  key={`${err.stageKey}-${err.workflowLabel ?? "stage"}-${i}`}
                >
                  <span className="font-medium">{err.stageLabel}</span>
                  {err.workflowLabel ? ` · ${err.workflowLabel}` : ""} —{" "}
                  {err.message}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {DOI_STAGES.map((stage, stageIndex) => {
          const dates: DOIStageDates = plan[stage.key] ?? {
            startDate: "",
            endDate: "",
            checked: {},
            workflowDates: {},
          };
          const workflows = getStagePageData(stage.key)?.workPackages ?? [];
          const workflowIds = workflows.map((w) => w.id);

          return (
            <StageCard
              key={stage.key}
              stage={stage}
              stageIndex={stageIndex}
              dates={dates}
              onSetBadgeColor={
                showStatus
                  ? (color) => setStageBadgeColor(stage.key, color)
                  : undefined
              }
              onToggleWorkflow={(workflowId) =>
                toggleWorkflow(stage.key, workflowId)
              }
              onUpdateWorkflowDate={(workflowId, field, val) =>
                updateWorkflowDate(
                  stage.key,
                  workflowId,
                  field,
                  val,
                  workflowIds,
                )
              }
            />
          );
        })}
      </div>

      {spanMs && minMs && maxMs && (
        <TimelineBar plan={plan} minMs={minMs} spanMs={spanMs} maxMs={maxMs} />
      )}
    </div>
  );
}
