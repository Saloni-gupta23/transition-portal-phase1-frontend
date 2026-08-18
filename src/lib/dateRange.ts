// lib/dateRange.ts
//
// Mirrors the backend's isValidRange() in utils/dateHelper.js: a range is only
// invalid when both ends are present and the end falls before the start.
// Dates are plain 'YYYY-MM-DD' strings here, so a string compare is enough.

/** The message the API returns, phrased for the user. */
export const DATE_RANGE_MESSAGE = "End date cannot be before the start date.";

/** True when both dates are set and `end` is earlier than `start`. */
export function isEndBeforeStart(
  start: string | null | undefined,
  end: string | null | undefined,
): boolean {
  if (!start || !end) return false;
  return end < start;
}
