//components/CustomSelect.tsx

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  allowOther?: boolean; // shows "Other" option with free-text input
  className?: string;
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Select…",
  disabled = false,
  searchable = false,
  allowOther = false,
  className,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [otherText, setOtherText] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const otherRef = useRef<HTMLInputElement>(null);

  // Detect if current value is a custom "other" value
  const isOtherValue = !!value && !options.includes(value);

  // Runs whenever value/options change, not just on mount. On the update page
  // both arrive asynchronously, so the mount-only version always saw an empty
  // value and a saved custom entry rendered as a plain value with the Other
  // input closed — re-saving then wiped it.
  useEffect(() => {
    if (isOtherValue) {
      setShowOtherInput(true);
      setOtherText(value);
    } else if (!value) {
      setShowOtherInput(false);
      setOtherText("");
    }
  }, [isOtherValue, value]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (open && searchable) setTimeout(() => searchRef.current?.focus(), 50);
  }, [open, searchable]);

  useEffect(() => {
    if (showOtherInput) setTimeout(() => otherRef.current?.focus(), 50);
  }, [showOtherInput]);

  const filtered = search.trim()
    ? options.filter((o) => o.toLowerCase().includes(search.toLowerCase()))
    : options;

  const handleSelect = (option: string) => {
    if (option === "__other__") {
      setShowOtherInput(true);
      setOpen(false);
      setSearch("");
      return;
    }
    setShowOtherInput(false);
    setOtherText("");
    onChange(option);
    setOpen(false);
    setSearch("");
  };

  const handleOtherConfirm = () => {
    if (otherText.trim()) onChange(otherText.trim());
  };

  const displayValue = showOtherInput
    ? otherText || "Enter custom value…"
    : value || placeholder;

  const hasValue = !!value;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((o) => !o)}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-md border bg-card px-3 text-sm transition-colors outline-none",
          "focus:border-ring focus:ring-2 focus:ring-ring/30",
          open ? "border-ring ring-2 ring-ring/30" : "border-border",
          disabled
            ? "cursor-not-allowed opacity-50"
            : "cursor-pointer hover:border-ring/50",
        )}
      >
        <span
          className={cn(
            "truncate",
            !hasValue && !showOtherInput && "text-muted-foreground",
          )}
        >
          {displayValue}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>

      {/* Other text input — shows inline below trigger */}
      {showOtherInput && (
        <div className="mt-1 flex gap-2">
          <input
            ref={otherRef}
            type="text"
            value={otherText}
            onChange={(e) => setOtherText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleOtherConfirm();
            }}
            placeholder="Type custom value…"
            className="h-8 flex-1 rounded-md border border-brand bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
          />
          <button
            type="button"
            onClick={handleOtherConfirm}
            className="h-8 rounded-md bg-brand px-3 text-xs font-semibold text-white hover:opacity-90"
          >
            OK
          </button>
          <button
            type="button"
            onClick={() => {
              setShowOtherInput(false);
              setOtherText("");
              onChange("");
            }}
            className="h-8 rounded-md border border-border px-2 text-xs text-muted-foreground hover:bg-muted"
          >
            ✕
          </button>
        </div>
      )}

      {/* Dropdown */}
      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-xl border border-border bg-card shadow-elevated animate-fade-in">
          {searchable && (
            <div className="border-b border-border px-3 py-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  ref={searchRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search…"
                  className="h-7 w-full rounded-md bg-surface pl-7 pr-2 text-xs outline-none"
                />
              </div>
            </div>
          )}

          <div className="max-h-52 overflow-y-auto py-1">
            {/* Clear / placeholder option */}
            <button
              type="button"
              onClick={() => handleSelect("")}
              className={cn(
                "flex w-full items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:bg-muted/60 transition-colors",
                !hasValue && !showOtherInput && "bg-brand-soft text-brand-deep",
              )}
            >
              <span className="flex-1 text-left">{placeholder}</span>
              {!hasValue && !showOtherInput && (
                <Check className="h-3.5 w-3.5" />
              )}
            </button>

            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                No results found
              </div>
            ) : (
              filtered.map((option) => {
                const selected = value === option && !showOtherInput;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => handleSelect(option)}
                    className={cn(
                      "flex w-full items-center gap-2 px-3 py-2 text-sm transition-colors",
                      selected
                        ? "bg-brand-soft text-brand-deep"
                        : "text-foreground hover:bg-muted/60",
                    )}
                  >
                    <span className="flex-1 text-left">{option}</span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })
            )}

            {/* Other option */}
            {allowOther && (
              <>
                <div className="mx-3 my-1 border-t border-border" />
                <button
                  type="button"
                  onClick={() => handleSelect("__other__")}
                  className={cn(
                    "flex w-full items-center gap-2 px-3 py-2 text-sm transition-colors",
                    showOtherInput
                      ? "bg-brand-soft text-brand-deep"
                      : "text-muted-foreground hover:bg-muted/60",
                  )}
                >
                  <span className="flex-1 text-left italic">
                    Other (enter manually)
                  </span>
                  {showOtherInput && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
