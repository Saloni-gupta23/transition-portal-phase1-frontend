// components/create-transition/StepBar.tsx

import { Check } from "lucide-react";
import { CREATE_STEPS } from "./types";

interface StepBarProps {
  current: number;
}

export function StepBar({ current }: StepBarProps) {
  return (
    <div className="mb-6 flex items-center gap-0">
      {CREATE_STEPS.map((step, i) => {
        const done = i < current;
        const active = i === current;

        return (
          <div key={step.id} className="flex flex-1 items-center">
            <div className="flex flex-1 flex-col items-center gap-1.5">
              <div
                className={[
                  "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all duration-200",
                  done
                    ? "bg-rag-green text-white"
                    : active
                      ? "scale-110 bg-brand text-brand-foreground shadow-elevated"
                      : "bg-muted text-muted-foreground",
                ].join(" ")}
              >
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span
                className={[
                  "hidden text-center text-[10px] font-medium leading-tight md:block",
                  active ? "text-foreground" : "text-muted-foreground",
                ].join(" ")}
              >
                {step.label}
              </span>
            </div>

            {i < CREATE_STEPS.length - 1 && (
              <div
                className={[
                  "mx-1 mb-4 h-px flex-1 rounded-full transition-colors duration-300",
                  done ? "bg-rag-green" : "bg-border",
                ].join(" ")}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
