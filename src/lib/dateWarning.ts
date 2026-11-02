// lib/dateWarning.ts

import { toast } from "sonner";
import { DATE_RANGE_MESSAGE, isEndBeforeStart } from "./dateRange";
import { formatDMY } from "./dateFormat";

/**
 * Pops a warning when a start/end pair is inverted.
 *
 * Toast ids are per-field so a user fixing one row doesn't stack duplicates,
 * and re-picking the same bad date replaces the existing toast instead of
 * queueing another.
 */
export function warnInvalidDateRange(
  start: string | null | undefined,
  end: string | null | undefined,
  fieldLabel?: string,
): boolean {
  if (!isEndBeforeStart(start, end)) return false;

  toast.warning(DATE_RANGE_MESSAGE, {
    id: `date-range:${fieldLabel ?? "default"}`,
    description: fieldLabel
      ? `${fieldLabel}: ${formatDMY(start)} → ${formatDMY(end)}`
      : `${formatDMY(start)} → ${formatDMY(end)}`,
  });
  return true;
}
