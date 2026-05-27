// components/update-project-panel/useUpdatePanel.ts

import { useState, useEffect } from "react";
import { doiService, type ApiDOIStage } from "@/services/doiService";
import {
  EMPTY_EDIT_STATE,
  type EditState,
  type UpdateProjectPanelProps,
} from "./types";

export function useUpdatePanel({
  project,
  open,
  onClose,
  onSave,
}: UpdateProjectPanelProps) {
  const [mounted, setMounted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [doiStages, setDoiStages] = useState<ApiDOIStage[]>([]);
  const [togglingWf, setTogglingWf] = useState<string | null>(null);
  const [form, setForm] = useState<EditState>(EMPTY_EDIT_STATE);

  // Portal mount guard
  useEffect(() => {
    setMounted(true);
  }, []);

  // Re-initialise form and load DOI stages whenever the panel opens
  useEffect(() => {
    if (!open) return;
    setForm({
      overallStatus: project.overallStatus ?? "",
      plannedStart: project.plannedStart ?? "",
      responsibleHQ: project.responsibleHQ ?? "",
      results: Array.isArray(project.results) ? project.results.join("\n") : "",
      nextSteps: Array.isArray(project.nextSteps)
        ? project.nextSteps.join("\n")
        : "",
      criticalPoints: Array.isArray(project.criticalPoints)
        ? project.criticalPoints.join("\n")
        : "",
    });
    setSaved(false);
    setError("");
    doiService
      .getAllStages(project.apiId)
      .then(setDoiStages)
      .catch(console.error);
  }, [open, project]);

  // Escape key + scroll lock
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const set = <K extends keyof EditState>(key: K, val: EditState[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      await onSave?.({
        overallStatus: form.overallStatus,
        plannedStart: form.plannedStart,
        responsibleHQ: form.responsibleHQ,
        results: form.results.split("\n").filter(Boolean),
        nextSteps: form.nextSteps.split("\n").filter(Boolean),
        criticalPoints: form.criticalPoints.split("\n").filter(Boolean),
      });
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        onClose();
      }, 1000);
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "Save failed. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleWorkflow = async (
    stageKey: string,
    workflowSeq: number,
    currentValue: boolean
  ) => {
    const key = `${stageKey}-${workflowSeq}`;
    setTogglingWf(key);
    try {
      await doiService.toggleWorkflow(
        project.apiId,
        stageKey,
        workflowSeq,
        !currentValue
      );
      const updated = await doiService.getAllStages(project.apiId);
      setDoiStages(updated);
    } catch (e) {
      console.error("Toggle failed", e);
    } finally {
      setTogglingWf(null);
    }
  };

  return {
    mounted,
    saving,
    saved,
    error,
    doiStages,
    togglingWf,
    form,
    set,
    handleSave,
    handleToggleWorkflow,
  };
}
