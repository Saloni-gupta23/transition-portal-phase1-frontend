//lib/utils.ts

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Key for comparing dropdown values: imported sheets vary in case and spacing
 * ("Electronics Engineering services "), which must still match the option.
 */
export function optionKey(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

/** An error's message for the user, or `fallback` when it has none. */
export function errorMessage(e: unknown, fallback: string) {
  return e instanceof Error && e.message ? e.message : fallback;
}

/** "Responsible TSSC" / "CSSC" / "ITSSC"; generic until a type is chosen. */
export function responsibleSscLabel(sscType?: string | null) {
  return `Responsible ${sscType || "SSC"}`;
}
