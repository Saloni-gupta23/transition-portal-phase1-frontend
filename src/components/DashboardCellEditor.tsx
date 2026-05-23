import { useEffect, useRef, useState } from "react";
import { X, Calendar } from "lucide-react";
import {
  transitionService,
  type DropdownOptions,
} from "@/services/transitionService";

// Fields that need a dropdown instead of free text
const DROPDOWN_FIELDS: Record<string, keyof DropdownOptions | "statuses"> = {
  unit: "units",
  vertical: "verticals",
  serviceArea: "serviceAreas",
  overallStatus: "statuses",
  capacityType: "capacityTypes",
};

const OVERALL_STATUSES = ["Yet to Start", "In Process", "Hold", "Cut Over"];

interface DashboardCellEditorProps {
  open: boolean;
  title: string;
  label: string;
  field: string; // EditableField key — used to pick input type
  initialValue: string;
  inputType?: "text" | "date";
  onClose: () => void;
  onSave: (value: string) => void;
}

export function DashboardCellEditor({
  open,
  title,
  label,
  field,
  initialValue,
  inputType = "text",
  onClose,
  onSave,
}: DashboardCellEditorProps) {
  const [value, setValue] = useState(initialValue);
  const [options, setOptions] = useState<DropdownOptions | null>(null);
  const dateInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setValue(initialValue);
      // Load dropdown options if this field needs one
      if (DROPDOWN_FIELDS[field]) {
        transitionService
          .getDropdownOptions()
          .then(setOptions)
          .catch(console.error);
      }
    }
  }, [open, initialValue, field]);

  if (!open) return null;

  const isDate = inputType === "date";
  const dropdownKey = DROPDOWN_FIELDS[field];
  const isDropdown = !!dropdownKey;

  let dropdownOptions: string[] = [];
  if (isDropdown && options) {
    if (dropdownKey === "statuses") {
      dropdownOptions = OVERALL_STATUSES;
    } else {
      dropdownOptions =
        (options[dropdownKey as keyof DropdownOptions] as string[]) ?? [];
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-foreground">{title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{label}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close editor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Input */}
        <div className="px-5 py-4">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Value
          </label>

          {isDropdown ? (
            <select
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none ring-ring/30 focus:border-ring focus:ring-2"
            >
              <option value="">Select…</option>
              {dropdownOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          ) : isDate ? (
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={dateInputRef}
                type="date"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-10 text-sm outline-none ring-ring/30 focus:border-ring focus:ring-2"
              />
              <button
                type="button"
                onClick={() => {
                  if (dateInputRef.current?.showPicker) {
                    dateInputRef.current.showPicker();
                  } else {
                    dateInputRef.current?.focus();
                  }
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Open calendar"
              >
                <Calendar className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none ring-ring/30 focus:border-ring focus:ring-2"
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(value)}
            className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:opacity-90"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

export default DashboardCellEditor;
