// lib/doiStatusRollup.ts
//
// Shared rules for rolling a set of RAG values up into a single DOI status
// (doi_stages.badge_color). Used in both sync directions so the dashboard and
// the Gantt chart can never disagree about what a mixed stage should show:
//
//   dashboard workflow ticks → DOI badge   (rolls up tick_color)
//   Gantt STATUS circles     → DOI badge   (rolls up rag_status)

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
