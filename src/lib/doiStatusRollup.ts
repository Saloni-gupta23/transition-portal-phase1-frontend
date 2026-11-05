// lib/doiStatusRollup.ts
//
// Shared rules for rolling RAG values up. The DOI badge (doi_stages.badge_color)
// and Gantt milestones are derived server-side after every workflow change
// (backend utils/doiStatus.js); deriveStageBadge mirrors that rule for
// optimistic display. rollupRagValues still drives a multi-workflow Gantt
// row's STATUS circle and DOI-4 row groups.

import type { ApiDOIStage } from "@/services/doiService";

export type RagValue = "green" | "amber" | "red" | null;

/**
 * Roll a set of RAG values up into one stage-level status.
 *
 *   - All values green                → "green"  (stage complete / on track)
 *   - Any value red                   → "red"    (blocked)
 *   - Any value amber (no red)        → "amber"  (at risk)
 *   - All values null/unset           → null     (not started)
 *   - Partial green, no red/amber     → "green"
 */
export function rollupRagValues(values: RagValue[]): RagValue {
  if (values.length === 0) return null;

  const hasRed = values.some((c) => c === "red");
  const hasAmber = values.some((c) => c === "amber");
  const hasGreen = values.some((c) => c === "green");
  const allGreen = values.every((c) => c === "green");
  const allNull = values.every((c) => !c);

  if (allNull) return null;
  if (allGreen) return "green";
  if (hasRed) return "red";
  if (hasAmber) return "amber";
  if (hasGreen) return "green"; // partial green, no red/amber
  return null;
}

/**
 * Whether picking `color` should also tick or untick the workflow it belongs to.
 *
 *   green → ticked, blank → unticked, amber/red → leave the tick alone.
 *
 * Amber and red are deliberately neutral: a workflow can be at risk or blocked
 * either before or after it is finished, so the colour says nothing about
 * completion. Returns null for "no change".
 */
export function completionForColor(color: RagValue): boolean | null {
  if (color === "green") return true;
  if (color === null) return false;
  return null;
}

type Workflow = ApiDOIStage["workflows"][number];

/** Ticked AND green — what counts towards a DOI / Gantt milestone. */
export function isWorkflowAchieved(wf: Workflow): boolean {
  return Boolean(wf.is_completed) && wf.tick_color === "green";
}

/**
 * The DOI-1 … DOI-5 badge: green only once every workflow of the stage is
 * ticked and green; otherwise red if any is red, amber if any is amber, else
 * blank. The server derives the stored badge with the same rule
 * (backend utils/doiStatus.js); this is for optimistic display.
 */
export function deriveStageBadge(workflows: Workflow[]): RagValue {
  if (workflows.length && workflows.every(isWorkflowAchieved)) return "green";
  if (workflows.some((w) => w.tick_color === "red")) return "red";
  if (workflows.some((w) => w.tick_color === "amber")) return "amber";
  return null;
}

/**
 * DOI in Progress: the first stage with an unticked workflow, or the last stage
 * once everything is ticked. The server stores the same thing in
 * transitions.current_doi (backend utils/doiStatus.js); this keeps the
 * dashboard live as ticks change without reloading the transition list.
 */
export function deriveDoiInProgress(stages: ApiDOIStage[]): number {
  const ordered = [...stages].sort((a, b) => a.stage_no - b.stage_no);
  const open = ordered.find((s) => s.workflows.some((w) => !w.is_completed));
  return open?.stage_no ?? ordered[ordered.length - 1]?.stage_no ?? 1;
}

/**
 * Derive a DOI status from workflow tick colors (dashboard side).
 * `workflowSeqs` selects which workflows count — all of them for a stage
 * badge, or one Gantt row's group for a DOI-4 row.
 */
export function deriveBadgeFromTickColors(
  workflows: ApiDOIStage["workflows"],
  workflowSeqs: number[],
): RagValue {
  return rollupRagValues(
    workflows
      .filter((w) => workflowSeqs.includes(w.workflow_seq))
      .map((w) => w.tick_color as RagValue),
  );
}

/**
 * Derive a DOI status from the Gantt STATUS circles (Gantt side).
 * Every workflow in the stage counts, so any red row turns the DOI red and
 * clearing the last coloured row clears the DOI.
 */
export function deriveBadgeFromRagStatus(
  workflows: ApiDOIStage["workflows"],
): RagValue {
  return rollupRagValues(workflows.map((w) => w.rag_status as RagValue));
}
