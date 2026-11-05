// components/create-transition/useNewTransition.ts

import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  transitionService,
  type DropdownOptions,
  type ApiUser,
} from "@/services/transitionService";
import { EMPTY_FORM, type NewTransitionForm } from "./types";

export function useNewTransition() {
  const nav = useNavigate();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<NewTransitionForm>(EMPTY_FORM);
  const [options, setOptions] = useState<DropdownOptions | null>(null);
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Load dropdown options + users on mount
  useEffect(() => {
    const load = async () => {
      try {
        const [opts, userList] = await Promise.all([
          transitionService.getDropdownOptions(),
          transitionService.getUsersList(),
        ]);
        setOptions(opts);
        setUsers(userList);
      } catch (e) {
        console.error("Failed to load options", e);
      } finally {
        setLoadingOptions(false);
      }
    };
    load();
  }, []);

  // Every step starts at the top. The scrolling element is the layout's
  // <main>, not the window, so reset both.
  useEffect(() => {
    document.querySelector("main")?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [step]);

  // Typed field setter
  const set = <K extends keyof NewTransitionForm>(
    key: K,
    val: NewTransitionForm[K],
  ) => setForm((f) => ({ ...f, [key]: val }));

  const next = () => setStep((s) => Math.min(s + 1, 2));
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  const handleCreate = async () => {
    setSubmitting(true);
    setSubmitError("");
    try {
      await transitionService.create({
        unit: form.unit || undefined,
        vertical: form.vertical || undefined,
        service_area: form.serviceArea || undefined,
        job_position: form.jobPosition || undefined,
        ssc_type: form.sscType || undefined,
        required_fte:
          form.requiredFTE !== "" ? Number(form.requiredFTE) : undefined,
        capacity_type: form.capacityType || undefined,
        planned_start_date: form.plannedStart || undefined,
        go_live_planned_date: form.goLivePlanned || undefined,
        overall_status: form.overallStatus || "Yet to Start",
        // fte_release_date / start_date_as_per_release /
        // agreement_date_to_hire_by_hq were collected by DetailsStep but never
        // put in the payload, so the user filled them in and the data was
        // silently dropped.
        fte_release_date: form.fteReleaseDate || undefined,
        start_date_as_per_release: form.startDateAsPerRelease || undefined,
        agreement_date_to_hire_by_hq: form.agreementDateToHireByHQ || undefined,
        fte_joining_date: form.fteJoiningDate || undefined,
        candidate_name: form.candidateName || undefined,
        hiring_inline_with_hq_requirement:
          form.hiringInlineWithHQRequirement || undefined,
        responsible_tssc_user_id: form.responsibleSSCUserId
          ? Number(form.responsibleSSCUserId)
          : undefined,
        responsible_ssc_name: form.responsibleSSCUserId
          ? undefined
          : form.responsibleSSCName.trim() || undefined,
        responsible_hq_name: form.responsibleHQ || undefined,
        doiPlan:
          Object.keys(form.doiPlan).length > 0 ? form.doiPlan : undefined,
      });
      // Full page load so the sidebar counters and dashboard are rebuilt from
      // fresh data.
      window.location.assign("/projects");
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to create transition.",
      );
      setSubmitting(false);
    }
  };

  return {
    step,
    form,
    set,
    options,
    users,
    loadingOptions,
    submitting,
    submitError,
    next,
    prev,
    handleCreate,
    nav,
  };
}
