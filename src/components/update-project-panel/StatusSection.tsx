// components/update-project-panel/StatusSection.tsx

import { Section, Field } from "./primitives";
import {
  OVERALL_STATUSES,
  INPUT_CLS,
  SELECT_CLS,
  type EditState,
} from "./types";

interface StatusSectionProps {
  form: EditState;
  set: <K extends keyof EditState>(key: K, val: EditState[K]) => void;
}

export function StatusSection({ form, set }: StatusSectionProps) {
  return (
    <>
      <Section title="Status">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Overall Status">
            <select
              value={form.overallStatus}
              onChange={(e) => set("overallStatus", e.target.value)}
              className={SELECT_CLS}
            >
              {OVERALL_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Planned Start at SSC">
            <input
              type="date"
              value={form.plannedStart}
              onChange={(e) => set("plannedStart", e.target.value)}
              className={INPUT_CLS}
            />
          </Field>
        </div>
      </Section>

      <Section title="Ownership">
        <Field label="Responsible HQ">
          <input
            type="text"
            value={form.responsibleHQ}
            onChange={(e) => set("responsibleHQ", e.target.value)}
            className={INPUT_CLS}
            placeholder="Name"
          />
        </Field>
      </Section>
    </>
  );
}
