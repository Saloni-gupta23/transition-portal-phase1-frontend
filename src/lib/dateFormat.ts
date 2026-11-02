// lib/dateFormat.ts
// Single place that decides how dates are shown: dd-mm-yyyy everywhere.
// Stored/transported values stay ISO (yyyy-mm-dd).

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

/** 'yyyy-mm-dd' (or an ISO timestamp) -> 'dd-mm-yyyy'. Empty/unparseable input is returned as ''. */
export function formatDMY(value?: string | null): string {
  if (!value) return "";
  const m = ISO_DATE.exec(value);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : value;
}

/** Same, but with a placeholder for empty values. */
export function formatDMYOrDash(value?: string | null): string {
  return formatDMY(value) || "—";
}

/** A Date (local time) -> 'dd-mm-yyyy'. */
export function formatDateObjDMY(d: Date): string {
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}-${mm}-${d.getFullYear()}`;
}
