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

/** "Responsible TSSC" / "CSSC" / "ITSSC"; generic until a type is chosen. */
export function responsibleSscLabel(sscType?: string | null) {
  return `Responsible ${sscType || "SSC"}`;
}
