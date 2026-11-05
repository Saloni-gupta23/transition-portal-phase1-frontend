// components/update-transition/useUpdateTransition.ts

import { useState, useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  transitionService,
  type DropdownOptions,
  type ApiUser,
} from "@/services/transitionService";
import { doiService } from "@/services/doiService";
import type { UpdateTransitionForm } from "./types";
import { EMPTY_UPDATE_FORM } from "./types";
import type { DOIPlan } from "@/components/create-transition/doi-planner/types";
import type { RagValue } from "@/components/projects/RagColorPopup";

function fmtDate(d: string | null | undefined): string {
  if (!d) return "";
  return d.split("T")[0];
}

/**
 * Empty form field -> `null`, so the API clears the column.
 *
 * Every field here used to be sent as `form.x || undefined`. JSON.stringify
 * drops undefined keys, and the API skips any key it does not receive — so
 * blanking a field submitted successfully and changed nothing. Clearing the
 * vertical after switching SSC type was the worst case: the UI showed it empty
 * while the database kept the old value.
 */
function orNull(v: string): string | null {
  const trimmed = v.trim();
  return trimmed === "" ? null : trimmed;
}

export function useUpdateTransition(transitionId: string) {
  const nav = useNavigate();

  const [form, setForm] = useState<UpdateTransitionForm>(EMPTY_UPDATE_FORM);
  const [options, setOptions] = useState<DropdownOptions | null>(null);
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [currentDoi, setCurrentDoi] = useState(1);

  // DOI status as loaded from the server, so on save we only push the stages
  // the user actually re-coloured (a blind re-push would flatten any per-row
  // Gantt statuses set manually on the Gantt chart).
  const initialBadgeColors = useRef<Record<string, RagValue>>({});
  // Completion state as loaded, so save only pushes workflows the user changed.
  const initialChecked = useRef<Record<string, Record<number, boolean>>>({});

  useEffect(() => {
    if (!transitionId) return;

    const load = async () => {
      setLoading(true);
      try {
        const [transition, doiStages, opts, userList] = await Promise.all([
          transitionService.getOne(transitionId),
          doiService.getAllStages(transitionId),
          transitionService.getDropdownOptions(),
          transitionService.getUsersList(),
        ]);

        setOptions(opts);
        setCurrentDoi(transition.current_doi ?? 1);
        setUsers(userList);

        // Build DOI plan from existing stage data
        const doiPlan: DOIPlan = {};
        initialBadgeColors.current = {};
        initialChecked.current = {};
        for (const stage of doiStages) {
          const checked: Record<number, boolean> = {};
          const workflowDates: Record<
            number,
            { startDate: string; endDate: string }
          > = {};

          for (const wf of stage.workflows) {
            checked[wf.workflow_seq] = Boolean(wf.is_completed);
            workflowDates[wf.workflow_seq] = {
              startDate: fmtDate(wf.start_date),
              endDate: fmtDate(wf.end_date),
            };
          }

          const badgeColor = (stage.badge_color as RagValue) ?? null;
          initialBadgeColors.current[stage.stage_key] = badgeColor;
          initialChecked.current[stage.stage_key] = { ...checked };

          doiPlan[stage.stage_key] = {
            startDate: fmtDate(stage.start_date),
            endDate: fmtDate(stage.end_date),
            checked,
            workflowDates,
            badgeColor,
          };
        }

        // Find responsible SSC user
        const sscUser = userList.find(
          (u) => u.id === transition.responsible_tssc_user_id,
        );

        setForm({
          unit: transition.unit ?? "",
          vertical: transition.vertical ?? "",
          serviceArea: transition.service_area ?? "",
          jobPosition: transition.job_position ?? "",
          sscType: transition.ssc_type ?? "",
          requiredFTE:
            transition.required_fte != null && transition.required_fte !== 0
              ? String(transition.required_fte)
              : "",
          capacityType: transition.capacity_type ?? "",
          plannedStart: fmtDate(transition.planned_start_date),
          goLivePlanned: fmtDate(transition.go_live_planned_date),
          overallStatus: transition.overall_status ?? "",
          fteReleaseDate: fmtDate(transition.fte_release_date),
          startDateAsPerRelease: fmtDate(transition.start_date_as_per_release),
          agreementDateToHireByHQ:
            transition.agreement_date_to_hire_by_hq ?? "",
          fteJoiningDate: fmtDate(transition.fte_joining_date),
          candidateName: transition.candidate_name ?? "",
          hiringInlineWithHQRequirement:
            transition.hiring_inline_with_hq_requirement ?? "",
          responsibleSSCUserId:
            transition.responsible_tssc_user_id != null
              ? String(transition.responsible_tssc_user_id)
              : "",
          responsibleSSCName: sscUser?.full_name ?? transition.owner_name ?? "",
          responsibleHQ: transition.responsible_hq_name ?? "",
          goLiveActualDate: fmtDate(transition.go_live_actual_date),
          doiPlan,
        });
      } catch (e) {
        console.error("Failed to load transition for update", e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [transitionId]);

  const set = <K extends keyof UpdateTransitionForm>(
    key: K,
    val: UpdateTransitionForm[K],
  ) => setForm((f) => ({ ...f, [key]: val }));

  const handleUpdate = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      // Update core transition fields.
      //
      // Nullable columns send `null` when blank so the field can actually be
      // cleared. `ssc_type` and `overall_status` are NOT NULL in the schema and
      // are required by the form's own validation, so they stay omit-if-blank.
      await transitionService.update(Number(transitionId), {
        unit: orNull(form.unit),
        vertical: orNull(form.vertical),
        service_area: orNull(form.serviceArea),
        job_position: orNull(form.jobPosition),
        ssc_type: form.sscType || undefined,
        required_fte:
          form.requiredFTE.trim() !== "" ? Number(form.requiredFTE) : null,
        capacity_type: orNull(form.capacityType),
        planned_start_date: orNull(form.plannedStart),
        go_live_planned_date: orNull(form.goLivePlanned),
        overall_status: form.overallStatus || undefined,
        fte_release_date: orNull(form.fteReleaseDate),
        start_date_as_per_release: orNull(form.startDateAsPerRelease),
        agreement_date_to_hire_by_hq: orNull(form.agreementDateToHireByHQ),
        fte_joining_date: orNull(form.fteJoiningDate),
        candidate_name: orNull(form.candidateName),
        hiring_inline_with_hq_requirement: orNull(
          form.hiringInlineWithHQRequirement,
        ),
        responsible_tssc_user_id: form.responsibleSSCUserId
          ? Number(form.responsibleSSCUserId)
          : null,
        // A chosen user replaces any typed or imported name.
        responsible_ssc_name: form.responsibleSSCUserId
          ? null
          : orNull(form.responsibleSSCName),
        responsible_hq_name: orNull(form.responsibleHQ),
        go_live_actual_date: orNull(form.goLiveActualDate),
      });

      // Update DOI stages + workflows
      for (const [stageKey, stageDates] of Object.entries(form.doiPlan)) {
        // Sent unconditionally. Guarding on "at least one date is set" meant
        // clearing both dates on a stage was a no-op — the request that would
        // have cleared them was the one request never made.
        await doiService.updateStage(Number(transitionId), stageKey, {
          start_date: orNull(stageDates.startDate ?? ""),
          end_date: orNull(stageDates.endDate ?? ""),
        });
        if (stageDates.workflowDates) {
          for (const [seqStr, dates] of Object.entries(
            stageDates.workflowDates,
          )) {
            const seq = Number(seqStr);
            await doiService.updateWorkflowDates(
              Number(transitionId),
              stageKey,
              seq,
              dates.startDate || null,
              dates.endDate || null,
            );
          }
        }
        if (stageDates.checked) {
          // Boolean() because the values originate from TINYINT(1) columns that
          // arrive as 0/1. Only changed rows are pushed — this used to PATCH
          // every workflow of every stage on every save.
          const initial = initialChecked.current[stageKey] ?? {};
          for (const [seqStr, isComplete] of Object.entries(
            stageDates.checked,
          )) {
            const seq = Number(seqStr);
            const next = Boolean(isComplete);
            if (initial[seq] === next) continue;
            await doiService.toggleWorkflow(
              Number(transitionId),
              stageKey,
              seq,
              next,
            );
            initial[seq] = next;
          }
          initialChecked.current[stageKey] = initial;
        }

        // DOI status → dashboard badge + Gantt STATUS column (green/amber/red)
        const badgeColor = stageDates.badgeColor ?? null;
        if (badgeColor !== (initialBadgeColors.current[stageKey] ?? null)) {
          await doiService.setBadgeColor(
            Number(transitionId),
            stageKey,
            badgeColor,
            true,
          );
          initialBadgeColors.current[stageKey] = badgeColor;
        }
      }

      // Return to the list that matches the saved running status. This keeps
      // edits to paused/cancelled transitions in their respective lists.
      if (form.overallStatus === "Hold") {
        nav({ to: "/projects/on-hold" });
      } else if (form.overallStatus === "Cancelled") {
        nav({ to: "/projects/cancelled" });
      } else {
        nav({ to: "/projects" });
      }
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to update transition.",
      );
      setSubmitting(false);
    }
  };

  return {
    form,
    currentDoi,
    set,
    options,
    users,
    loading,
    submitting,
    submitError,
    handleUpdate,
  };
}
