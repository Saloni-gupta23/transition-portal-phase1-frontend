// lib/transitionImport.ts
// Turns an uploaded Excel/CSV sheet into rows for POST /transitions/import.
//
// Two layouts are understood:
//  - the workbook ExportButton writes (headers in row 1), so an export can be
//    re-imported;
//  - the legacy "Tracking List" maintained by hand before this app: title rows
//    on top ("Responsible: TSSC"), a row of stage labels ("DOI 1", "Start
//    date", "End date") above the real header row, then one column per DOI
//    workflow holding "x" when done.
// The header row is located by content, so either layout (or a variant with
// extra title rows) works.

import * as XLSX from "xlsx";
import { DOI_STAGES } from "@/data/doiData";
import type {
  DoiPlanStage,
  ImportSheetColumns,
  ImportTransitionRow,
} from "@/services/transitionService";

type FieldKey = Exclude<keyof ImportTransitionRow, "row" | "doiPlan">;

/**
 * Header (lower-cased, letters/digits only) -> field. Several spellings per
 * field because historical sheets were maintained by hand.
 */
const HEADER_ALIASES: Record<string, FieldKey> = {
  unit: "unit",
  vertical: "vertical",
  servicearea: "service_area",
  jobposition: "job_position",
  position: "job_position",
  ssctype: "ssc_type",
  ssc: "ssc_type",
  requiredfte: "required_fte",
  fte: "required_fte",
  capacitytype: "capacity_type",
  newcapacityorrelocationfromhqreplacementofthepositioninhq: "capacity_type",
  newcapacityorrelocationfromhq: "capacity_type",
  responsiblessc: "owner_name",
  responsibletssc: "owner_name",
  responsiblecssc: "owner_name",
  responsibleitssc: "owner_name",
  owner: "owner_name",
  transitionowner: "owner_name",
  responsiblehq: "responsible_hq_name",
  plannedstart: "planned_start_date",
  plannedstartdate: "planned_start_date",
  plannedstartofactivityatssc: "planned_start_date",
  plannedstartofactivityatsscmasterplan: "planned_start_date",
  startdate: "planned_start_date",
  plannedend: "go_live_planned_date",
  plannedenddate: "go_live_planned_date",
  enddate: "go_live_planned_date",
  goliveplanneddate: "go_live_planned_date",
  fterelease: "fte_release_date",
  ftereleasedate: "fte_release_date",
  startdateasperrelease: "start_date_as_per_release",
  agreementdatetohirebyhq: "agreement_date_to_hire_by_hq",
  agreementdatetohirebyhqstakeholder: "agreement_date_to_hire_by_hq",
  ftejoiningdate: "fte_joining_date",
  joiningdate: "fte_joining_date",
  candidatename: "candidate_name",
  candidate: "candidate_name",
  hiringinlinewithhqrequirement: "hiring_inline_with_hq_requirement",
  hiringinlinewithhqrequiremnt: "hiring_inline_with_hq_requirement",
  overallstatus: "overall_status",
  runningstatus: "overall_status",
  status: "overall_status",
  ragstatus: "rag_status",
  rag: "rag_status",
  currentdoistage: "current_doi",
  currentdoi: "current_doi",
  doistage: "current_doi",
  doiinprogress: "current_doi",
  resultssincelastupdate: "results_text",
  results: "results_text",
  nextsteps: "next_steps_text",
  criticalpoints: "critical_points_text",
  refid: "ref_id",
  uniqid: "uniq_id",
  goliveactualdate: "go_live_actual_date",
  re: "re",
  year: "transition_year",
};

/**
 * Legacy checklist headers whose wording differs too much from the app's
 * workflow label to be matched automatically (see matchWorkflow).
 */
const WORKFLOW_ALIASES: Record<string, { stage: string; seq: number }> = {
  trainingcompletedknowledgetransfercompleted: { stage: "execution", seq: 4 },
  trainingcompleted: { stage: "execution", seq: 4 },
  knowledgetransfercompleted: { stage: "execution", seq: 4 },
  chargingratereclculatedbasedonjobdescription: {
    stage: "operative-planning",
    seq: 4,
  },
};

/** Shared leading letters needed to treat a header as a workflow label. */
const WORKFLOW_PREFIX_MIN = 14;

const DATE_FIELDS = new Set<FieldKey>([
  "planned_start_date",
  "go_live_planned_date",
  "fte_release_date",
  "start_date_as_per_release",
  "fte_joining_date",
  "go_live_actual_date",
]);

// Mirror the backend's utils/constants.js, which re-validates every row.
const SSC_TYPES = ["TSSC", "CSSC", "ITSSC"];
const OVERALL_STATUSES = [
  "Yet to Start",
  "In Process",
  "Hold",
  "Cut Over",
  "Inactive",
  "Cancelled",
];
/**
 * Running Status wording (lower-cased) that is not an app status. These are
 * all phases of a live transition, so they import as "In Process".
 */
const STATUS_ALIASES: Record<string, string> = {
  "in progress": "In Process",
  hired: "In Process",
  training: "In Process",
  "go-live planned": "In Process",
};
/** Anything else in a sheet's FTE column imports as blank (shown as a dash). */
const IMPORT_FTE_VALUES = [0.5, 1];
const RAG_OPTIONS = ["Green", "Amber", "Red"];
const YES_NO_TBD = ["Yes", "No", "TBD"];
const CAPACITY_TYPES = [
  "New Capacity",
  "Relocation from HQ",
  "Ramp-up",
  "Replacement",
];

/** Checklist cell values that mean "done". Anything else non-blank is flagged. */
const DONE_MARKS = new Set([
  "x",
  "yes",
  "y",
  "done",
  "completed",
  "✓",
  "✔",
  "1",
  "true",
]);
const NOT_DONE_MARKS = new Set(["no", "n", "0", "false", "open", "pending"]);

/** Columns of the downloadable template — the export's own headers. */
export const TEMPLATE_HEADERS = [
  "Ref ID",
  "Uniq ID",
  "Unit",
  "Vertical",
  "Service Area",
  "Job Position",
  "SSC Type",
  "Required FTE",
  "Capacity Type",
  "Responsible SSC",
  "Responsible HQ",
  "Planned Start",
  "FTE Release Date",
  "Start Date as per Release",
  "Agreement Date to Hire by HQ (Stakeholder)",
  "FTE Joining Date",
  "Candidate Name",
  "Hiring Inline with HQ Requirement",
  "Go live Planned date",
  "Go-live actual Date",
  "Overall Status",
  "RAG Status",
  "DOI in Progress",
  "Results since last update",
  "Next Steps",
  "Critical Points",
  "Re",
  "Year",
];

type Column =
  | { kind: "field"; index: number; label: string; field: FieldKey }
  | {
      kind: "workflow";
      index: number;
      label: string;
      stage: string;
      seq: number;
    }
  | {
      kind: "stageDone" | "stageStart" | "stageEnd";
      index: number;
      label: string;
      stage: string;
    };

export interface ParsedRow {
  data: ImportTransitionRow;
  errors: string[];
  /** Imported anyway, but worth a look. */
  warnings: string[];
}

export interface ParsedSheet {
  sheetName: string;
  rows: ParsedRow[];
  /** Headers that matched nothing and were ignored. */
  unknownHeaders: string[];
  /** SSC Type read from the sheet's title rows, applied to rows without one. */
  sheetSSC: string | null;
  /** Number of DOI workflow columns recognised (legacy tracking layout). */
  workflowColumns: number;
  /** Lets a replacing row clear the fields the sheet has but left blank. */
  sheetColumns: ImportSheetColumns;
}

const normalise = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, "");

const pad = (n: number) => String(n).padStart(2, "0");

function isRealDate(y: number, m: number, d: number) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Excel serial of 2000-01-01. Anything lower is a slip, not a transition date:
 * a bare year (2025) in a date cell would otherwise read as 1905-07-17.
 */
const MIN_DATE_SERIAL = 36526;

/**
 * Excel serial, 'dd-mm-yyyy' (the app's display format; '/' and '.' also
 * accepted) or 'yyyy-mm-dd' -> 'yyyy-mm-dd'. Returns null when unparseable.
 * Day-first is assumed for slash dates typed as text, matching how the app
 * shows dates. (Real Excel date cells arrive as serials and are unambiguous.)
 */
export function toIsoDate(value: unknown): string | null {
  if (typeof value === "number") {
    // Read as raw serials (not cellDates) and converted in UTC so no timezone
    // shift creeps in. Day 0 is 1899-12-30, which absorbs Excel's fictitious
    // 1900-02-29 for every date after it.
    if (!Number.isFinite(value) || value < MIN_DATE_SERIAL) return null;
    const dt = new Date(
      Date.UTC(1899, 11, 30) + Math.floor(value) * 86_400_000,
    );
    return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
  }
  const s = String(value).trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
  if (m) {
    const [y, mo, d] = [+m[1], +m[2], +m[3]];
    return isRealDate(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
  }
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (m) {
    const [d, mo, y] = [+m[1], +m[2], +m[3]];
    return isRealDate(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
  }
  return null;
}

function matchOption(value: string, options: string[]) {
  const v = value.toLowerCase();
  return options.find((o) => o.toLowerCase() === v);
}

/** "New capacity " / "relocation" etc. -> the dropdown's spelling. */
function matchCapacityType(value: string) {
  const exact = matchOption(value, CAPACITY_TYPES);
  if (exact) return exact;
  const v = value.toLowerCase();
  if (v.includes("new")) return "New Capacity";
  if (v.includes("relocation")) return "Relocation from HQ";
  if (v.includes("replacement")) return "Replacement";
  if (v.includes("ramp")) return "Ramp-up";
  return value;
}

/** Blank cells and the export's "—" placeholder both mean "no value". */
function isBlank(v: unknown) {
  if (v === null || v === undefined) return true;
  const s = String(v).trim();
  return s === "" || s === "—" || s === "-";
}

const WORKFLOW_LABELS = DOI_STAGES.flatMap((s) =>
  s.workflows.map((w) => ({
    stage: s.key,
    seq: w.id,
    norm: normalise(w.label),
  })),
);

function commonPrefix(a: string, b: string) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
}

/**
 * Maps a checklist header to a DOI workflow: an explicit alias, an exact label
 * match, or the label sharing the longest (and long enough) leading run of
 * letters — legacy headers are the app's labels with small edits ("profiles/job
 * description" vs "profiles / job descriptions").
 */
function matchWorkflow(label: string) {
  const norm = normalise(label);
  if (WORKFLOW_ALIASES[norm]) return WORKFLOW_ALIASES[norm];
  let best: (typeof WORKFLOW_LABELS)[number] | null = null;
  let bestLen = 0;
  for (const w of WORKFLOW_LABELS) {
    const len = w.norm === norm ? Infinity : commonPrefix(w.norm, norm);
    if (len > bestLen) {
      best = w;
      bestLen = len;
    }
  }
  return best && bestLen >= WORKFLOW_PREFIX_MIN
    ? { stage: best.stage, seq: best.seq }
    : null;
}

type Grid = unknown[][];

const cellText = (grid: Grid, r: number, c: number) =>
  String(grid[r]?.[c] ?? "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * The row (within the top 20) recognising the most distinct fields, needing at
 * least two. Not "first", and not raw cell hits: the legacy sheet's
 * stage-label row above the headers repeats "Start date" / "End date" once per
 * stage.
 */
function findHeaderRow(grid: Grid) {
  let best = -1;
  let bestHits = 1;
  for (let r = 0; r < Math.min(grid.length, 20); r++) {
    const fields = new Set<FieldKey>();
    for (const v of grid[r] ?? []) {
      const field = typeof v === "string" && HEADER_ALIASES[normalise(v)];
      if (field) fields.add(field);
    }
    const hits = fields.size;
    if (hits > bestHits) {
      best = r;
      bestHits = hits;
    }
  }
  return best;
}

/**
 * Builds the column map. A blank header cell falls back to the row above,
 * which is where the legacy sheet labels its per-stage "DOI n" / "Start date"
 * / "End date" columns. Those date columns belong to the "DOI n" before them.
 */
function buildColumns(grid: Grid, headerRow: number) {
  const width = Math.max(
    grid[headerRow]?.length ?? 0,
    headerRow > 0 ? (grid[headerRow - 1]?.length ?? 0) : 0,
  );
  const columns: Column[] = [];
  const unknownHeaders: string[] = [];
  let stageForDates: string | null = null;

  for (let c = 0; c < width; c++) {
    const label =
      cellText(grid, headerRow, c) ||
      (headerRow > 0 ? cellText(grid, headerRow - 1, c) : "");
    if (!label) continue;
    const norm = normalise(label);

    const doi = /^doi([1-5])$/.exec(norm);
    if (doi) {
      const stage = DOI_STAGES[Number(doi[1]) - 1].key;
      columns.push({ kind: "stageDone", index: c, label, stage });
      stageForDates = stage;
      continue;
    }
    if (stageForDates && (norm === "startdate" || norm === "enddate")) {
      columns.push({
        kind: norm === "startdate" ? "stageStart" : "stageEnd",
        index: c,
        label,
        stage: stageForDates,
      });
      continue;
    }
    stageForDates = null;

    const field = HEADER_ALIASES[norm];
    if (field) {
      columns.push({ kind: "field", index: c, label, field });
      continue;
    }
    const wf = matchWorkflow(label);
    if (wf) {
      columns.push({ kind: "workflow", index: c, label, ...wf });
      continue;
    }
    unknownHeaders.push(label);
  }
  return { columns, unknownHeaders };
}

/** "Responsible: TSSC" / "TSSC Service Implementation" above the headers. */
function detectSheetSSC(grid: Grid, headerRow: number, columns: Column[]) {
  const texts: string[] = [];
  for (let r = 0; r < headerRow; r++) {
    for (const v of grid[r] ?? []) if (typeof v === "string") texts.push(v);
  }
  // "Responsible TSSC" as the owner column's header is a weaker hint.
  for (const col of columns) {
    if (col.kind === "field" && col.field === "owner_name")
      texts.push(col.label);
  }
  for (const t of texts) {
    const m = /\b(TSSC|CSSC|ITSSC)\b/i.exec(t);
    if (m) return m[1].toUpperCase();
  }
  return null;
}

function applyField(
  data: ImportTransitionRow,
  errors: string[],
  warnings: string[],
  field: FieldKey,
  label: string,
  value: unknown,
) {
  const text = String(value).trim();

  if (DATE_FIELDS.has(field)) {
    const iso = toIsoDate(value);
    // A bad date never costs the row: it imports blank (shown as a dash).
    if (iso) (data[field] as string) = iso;
    else warnings.push(`"${label}" is not a valid date (${text}); left blank.`);
    return;
  }

  switch (field) {
    case "ssc_type": {
      const ssc = matchOption(text, SSC_TYPES);
      if (ssc) data.ssc_type = ssc;
      else errors.push(`SSC Type must be one of ${SSC_TYPES.join(", ")}.`);
      break;
    }
    // case "overall_status": {
    //   const status =
    //     matchOption(text, OVERALL_STATUSES) ??
    //     STATUS_ALIASES[text.toLowerCase()];
    //   if (status) data.overall_status = status;
    //   else errors.push(`Unknown status "${text}".`);
    //   break;
    // }
    case "rag_status": {
      const rag = matchOption(text, RAG_OPTIONS);
      if (rag) data.rag_status = rag;
      else errors.push(`RAG Status must be Green, Amber or Red.`);
      break;
    }
    case "required_fte": {
      const n = Number(text);
      if (IMPORT_FTE_VALUES.includes(n)) data.required_fte = n;
      else warnings.push(`Required FTE "${text}" is not 0.5 or 1; left blank.`);
      break;
    }
    case "current_doi":
      // DOI in Progress follows the ticks (see parseRow); the sheet's own
      // value is recognised as a column but not used.
      break;
    case "capacity_type":
      data.capacity_type = matchCapacityType(text);
      break;
    case "agreement_date_to_hire_by_hq":
      // Free text in the DB, but often typed into Excel as a real date.
      data[field] =
        typeof value === "number" ? (toIsoDate(value) ?? text) : text;
      break;
    case "hiring_inline_with_hq_requirement":
      data[field] = matchOption(text, YES_NO_TBD) ?? text;
      break;
    default:
      (data[field] as string) = text;
  }
}

function parseRow(
  cells: unknown[],
  columns: Column[],
  rowNo: number,
  defaultSSC: string | null,
  lockedSSC: string | null,
): ParsedRow | null {
  const data: ImportTransitionRow = { row: rowNo };
  const errors: string[] = [];
  const warnings: string[] = [];
  const plan: Record<string, DoiPlanStage> = {};
  const stageDone = new Set<string>();
  let hasField = false;
  let hasDoi = false;

  const planFor = (stage: string) => (plan[stage] ??= {});

  for (const col of columns) {
    const value = cells[col.index];
    if (isBlank(value)) continue;
    const text = String(value).trim();

    switch (col.kind) {
      case "field":
        hasField = true;
        applyField(data, errors, warnings, col.field, col.label, value);
        break;
      case "workflow":
      case "stageDone": {
        const mark = text.toLowerCase();
        if (NOT_DONE_MARKS.has(mark)) break;
        if (!DONE_MARKS.has(mark)) {
          warnings.push(
            `"${col.label}" = "${text}" not understood; left unticked.`,
          );
          break;
        }
        hasDoi = true;
        if (col.kind === "workflow") {
          (planFor(col.stage).checked ??= {})[col.seq] = true;
        } else {
          stageDone.add(col.stage);
        }
        break;
      }
      case "stageStart":
      case "stageEnd": {
        const iso = toIsoDate(value);
        if (!iso) {
          warnings.push(
            `"${col.label}" (${col.stage}) is not a valid date (${text}); left blank.`,
          );
          break;
        }
        hasDoi = true;
        planFor(col.stage)[
          col.kind === "stageStart" ? "startDate" : "endDate"
        ] = iso;
        break;
      }
    }
  }

  if (!hasField) return null;

  // A stage marked done in the sheet is signed off, so every one of its
  // workflows counts as complete — including ones the old sheet never tracked
  // (it has 3 Execution items, the app has 7).
  for (const key of stageDone) {
    const stage = DOI_STAGES.find((s) => s.key === key)!;
    const checked = (planFor(key).checked ??= {});
    for (const wf of stage.workflows) checked[wf.id] = true;
  }

  for (const [key, p] of Object.entries(plan)) {
    if (p.startDate && p.endDate && p.endDate < p.startDate) {
      const title = DOI_STAGES.find((s) => s.key === key)?.title ?? key;
      delete p.endDate;
      warnings.push(`${title}: end date is before start date; left blank.`);
    }
  }

  // For the preview; the server derives the stored value the same way:
  // first stage not fully ticked, or the last stage when all of them are.
  const openStage = DOI_STAGES.findIndex(
    (s) => !s.workflows.every((wf) => plan[s.key]?.checked?.[wf.id]),
  );
  data.current_doi = openStage === -1 ? DOI_STAGES.length : openStage + 1;

  if (hasDoi) {
    data.doiPlan = plan;
    if (data.overall_status === undefined) data.overall_status = "In Process";
  }

  if (!data.ssc_type && defaultSSC) data.ssc_type = defaultSSC;
  if (lockedSSC) {
    if (!data.ssc_type) data.ssc_type = lockedSSC;
    else if (data.ssc_type !== lockedSSC) {
      errors.push(`You can only import ${lockedSSC} transitions.`);
    }
  } else if (!data.ssc_type) {
    errors.push("SSC Type is required.");
  }

  if (
    data.planned_start_date &&
    data.go_live_planned_date &&
    data.go_live_planned_date < data.planned_start_date
  ) {
    delete data.go_live_planned_date;
    warnings.push("Go live Planned date is before Planned Start; Go live Planned date left blank.");
  }

  return { data, errors, warnings };
}

/**
 * Picks the "Transitions" sheet if there is one (the export's master sheet),
 * otherwise the first sheet with a recognisable header row. Row numbers match
 * what Excel shows.
 */
export async function parseImportFile(
  file: File,
  lockedSSC: string | null,
): Promise<ParsedSheet> {
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const ordered = [
    ...wb.SheetNames.filter((n) => n.trim().toLowerCase() === "transitions"),
    ...wb.SheetNames.filter((n) => n.trim().toLowerCase() !== "transitions"),
  ];

  for (const sheetName of ordered) {
    const ws = wb.Sheets[sheetName];
    if (!ws["!ref"]) continue;
    const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      raw: true,
      defval: "",
      blankrows: true,
    });
    const headerRow = findHeaderRow(grid);
    if (headerRow === -1) continue;

    const { columns, unknownHeaders } = buildColumns(grid, headerRow);
    const sheetSSC = detectSheetSSC(grid, headerRow, columns);
    // grid[0] is the first row of the sheet's used range, not necessarily A1.
    const firstRow = XLSX.utils.decode_range(ws["!ref"]).s.r + 1;

    const rows: ParsedRow[] = [];
    for (let r = headerRow + 1; r < grid.length; r++) {
      const parsed = parseRow(
        grid[r] ?? [],
        columns,
        firstRow + r,
        sheetSSC,
        lockedSSC,
      );
      if (parsed) rows.push(parsed);
    }

    const fields = columns.flatMap((c) => (c.kind === "field" ? [c.field] : []));
    return {
      sheetName,
      rows,
      unknownHeaders,
      sheetSSC,
      workflowColumns: columns.filter((c) => c.kind === "workflow").length,
      sheetColumns: {
        fields,
        doi: columns.some((c) => c.kind !== "field"),
      },
    };
  }

  throw new Error(
    "No recognised columns. Download the template to see the expected headers.",
  );
}

export function downloadImportTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS]);
  ws["!cols"] = TEMPLATE_HEADERS.map((h) => ({
    wch: Math.max(h.length + 2, 14),
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Transitions");
  XLSX.writeFile(wb, "PxC_Transitions_Import_Template.xlsx");
}
