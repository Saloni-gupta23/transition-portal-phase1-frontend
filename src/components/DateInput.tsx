// components/DateInput.tsx
// Drop-in replacement for <input type="date">. The browser's native date input
// renders in the OS locale (mm/dd/yyyy on many machines), so the visible text is
// our own dd-mm-yyyy while a transparent native input on top provides the
// picker and the yyyy-mm-dd value/onChange contract.
import { forwardRef, type InputHTMLAttributes } from "react";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDMY } from "@/lib/dateFormat";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value"> & {
  value: string;
};

export const DateInput = forwardRef<HTMLInputElement, Props>(function DateInput(
  { value, className, onClick, ...rest },
  ref,
) {
  const fullWidth = /(^|\s)w-full(\s|$)/.test(className ?? "");
  return (
    <span
      className={cn("relative", fullWidth ? "block w-full" : "inline-block")}
    >
      <input
        {...rest}
        ref={ref}
        type="date"
        value={value}
        onClick={(e) => {
          onClick?.(e);
          try {
            if (!rest.disabled) e.currentTarget.showPicker?.();
          } catch {
            /* picker unavailable — native behaviour still applies */
          }
        }}
        className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />
      <input
        type="text"
        readOnly
        tabIndex={-1}
        aria-hidden
        disabled={rest.disabled}
        value={formatDMY(value)}
        placeholder="dd-mm-yyyy"
        className={cn(
          "pointer-events-none pr-8 peer-focus:border-ring peer-focus:ring-2 peer-focus:ring-ring/30",
          className,
        )}
      />
      <Calendar className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
    </span>
  );
});
