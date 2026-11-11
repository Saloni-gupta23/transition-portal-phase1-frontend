//components/CustomSelect.tsx

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Search } from "lucide-react";
import { cn, optionKey } from "@/lib/utils";

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  allowOther?: boolean; // shows "Other" option with free-text input
  allowTypedValue?: boolean;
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
  allowTypedValue = false,
  className,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [otherText, setOtherText] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const otherRef = useRef<HTMLInputElement>(null);

  // The listed option this value is, whatever its case or spacing.
  const findOption = (text: string) =>
    options.find((o) => optionKey(o) === optionKey(text));
  const matchedOption = value ? findOption(value) : undefined;
  const isOtherValue = !!value && !matchedOption;

  // A custom value simply shows in the box; the input below only opens when
  // "Other" is picked. Closes when the form clears the value (changing Function
  // clears Vertical), but not while it has focus: backspacing to empty must
  // not close it.
  useEffect(() => {
    if (!value && document.activeElement !== otherRef.current) {
      setShowOtherInput(false);
      setOtherText("");
    }
  }, [value]);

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
  const typedOption = search.trim();
  const typedOptionMatches = filtered.some(
    (option) => optionKey(option) === optionKey(typedOption),
  );

  const handleSelect = (option: string) => {
    if (option === "__other__") {
      setOtherText(isOtherValue ? value : "");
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

  // Typed text reaches the form on every keystroke, so pressing Update without
  // confirming still saves it. The tick (or Enter) just puts it in the box,
  // using the listed spelling if it turns out to be one of the options.
  const confirmOther = () => {
    const trimmed = otherText.trim();
    if (trimmed) {
      const next = findOption(trimmed) ?? trimmed;
      if (next !== value) onChange(next);
    }
    setShowOtherInput(false);
    setOtherText("");
  };

  const handleOtherBlur = () => {
    const trimmed = otherText.trim();
    if (!trimmed) {
      setShowOtherInput(false);
      setOtherText("");
    } else if (trimmed !== otherText) {
      setOtherText(trimmed);
      onChange(trimmed);
    }
  };

  const displayValue = showOtherInput
    ? otherText || "Enter custom value…"
    : (matchedOption ?? value) || placeholder;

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
            onChange={(e) => {
              setOtherText(e.target.value);
              onChange(e.target.value);
            }}
            onBlur={handleOtherBlur}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                confirmOther();
              }
            }}
            placeholder="Type custom value…"
            className="h-8 flex-1 rounded-md border border-brand bg-card px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
          />
          <button
            type="button"
            title="Confirm"
            aria-label="Confirm value"
            onClick={confirmOther}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand text-white hover:opacity-90"
          >
            <Check className="h-4 w-4" />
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
                const selected = matchedOption === option && !showOtherInput;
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

            {allowTypedValue && typedOption && !typedOptionMatches && (
              <>
                <div className="mx-3 my-1 border-t border-border" />
                <button
                  type="button"
                  onClick={() => handleSelect(typedOption)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-left text-foreground transition-colors hover:bg-muted/60"
                >
                  <span className="flex-1">
                    Use “{typedOption}” as custom value
                  </span>
                </button>
              </>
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
                    showOtherInput || isOtherValue
                      ? "bg-brand-soft text-brand-deep"
                      : "text-muted-foreground hover:bg-muted/60",
                  )}
                >
                  <span className="flex-1 text-left italic">
                    Other (enter manually)
                  </span>
                  {(showOtherInput || isOtherValue) && (
                    <Check className="h-3.5 w-3.5 shrink-0" />
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
