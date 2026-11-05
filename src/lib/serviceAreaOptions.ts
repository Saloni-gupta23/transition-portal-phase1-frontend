// lib/serviceAreaOptions.ts
//
// Shared Function -> Vertical -> Service Area drill-down rules.
//
// The create form and the update form each had their own copy of this logic,
// hardcoded to `ssc === "TSSC"`. That is why ITSSC silently lost its mapping:
// its verticals existed, its service areas existed, but nothing connected them,
// so every ITSSC vertical offered the full flat list of all 15 areas.
//
// Which SSC types drill down is now data, not code — an SSC narrows by vertical
// whenever the API sends service areas for its verticals. Adding a drill-down
// for CSSC needs a backend change only.

import { optionKey } from "@/lib/utils";
import type { DropdownOptions } from "@/services/transitionService";

type Options = DropdownOptions | null | undefined;

/** Map lookup by SSC / vertical name, ignoring case and spacing. */
function lookup(
  map: Record<string, string[]> | undefined,
  key: string,
): string[] | undefined {
  if (!map) return undefined;
  const wanted = optionKey(key);
  const hit = Object.keys(map).find((k) => optionKey(k) === wanted);
  return hit === undefined ? undefined : map[hit];
}

/**
 * The combined drill-down map. Falls back to the TSSC-only map so a frontend
 * running against a backend that predates `serviceAreasByVertical` keeps its
 * TSSC behaviour instead of breaking.
 */
function drilldown(options: Options): Record<string, string[]> | undefined {
  return options?.serviceAreasByVertical ?? options?.serviceAreasByTSSCVertical;
}

/** Verticals available for the selected SSC type. */
export function getVerticalOptions(options: Options, ssc: string): string[] {
  if (!ssc) return [];
  return lookup(options?.verticalsBySSC, ssc) ?? [];
}

/**
 * True when this SSC type narrows its service areas by vertical, i.e. at least
 * one of its verticals has service areas of its own.
 */
export function usesVerticalDrilldown(options: Options, ssc: string): boolean {
  if (!ssc) return false;
  const map = drilldown(options);
  if (!map) return false;
  return getVerticalOptions(options, ssc).some((v) => !!lookup(map, v)?.length);
}

/**
 * Service areas to offer for the current Function + Vertical pair.
 *
 * For a drill-down SSC the list is empty until a vertical is picked, and empty
 * again if that vertical has no mapping — a typed-in custom vertical, say. That
 * matches how TSSC has always behaved.
 */
export function getServiceAreaOptions(
  options: Options,
  ssc: string,
  vertical: string,
): string[] {
  if (!ssc) return [];
  if (usesVerticalDrilldown(options, ssc)) {
    if (!vertical) return [];
    return lookup(drilldown(options), vertical) ?? [];
  }
  return lookup(options?.serviceAreasBySSC, ssc) ?? [];
}

/** Service Area stays disabled until the fields it depends on are filled in. */
export function isServiceAreaDisabled(
  options: Options,
  ssc: string,
  vertical: string,
): boolean {
  if (!ssc) return true;
  return usesVerticalDrilldown(options, ssc) && !vertical;
}
