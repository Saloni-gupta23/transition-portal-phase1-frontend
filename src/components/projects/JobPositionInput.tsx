// components/projects/JobPositionInput.tsx
import { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";

const JOB_POSITIONS = [
  "GET",
  "Engineer",
  "Senior Engineer",
  "Lead Engineer",
  "Senior Lead Engineer",
  "Principal Engineer",
  "Chief Engineer",
  "Manager",
  "Senior Manager",
  "Assistant General Manager",
  "Deputy General Manager",
  "Vice President",
  "Senior Vice President",
];

interface JobPositionInputProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export function JobPositionInput({
  value,
  onChange,
  placeholder = "Search job position…",
  className,
}: JobPositionInputProps) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [popupPos, setPopupPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // Sync external value → local query
  useEffect(() => {
    setQuery(value);
  }, [value]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const suggestions = useMemo(() => {
    if (!query.trim()) return JOB_POSITIONS;
    const q = query.toLowerCase();
    return JOB_POSITIONS.filter(
      (p) =>
        p
          .toLowerCase()
          .split(" ")
          .some((word) => word.startsWith(q)) || p.toLowerCase().includes(q),
    );
  }, [query]);

  const openDropdown = () => {
    if (inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      setPopupPos({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
      });
    }
    setOpen(true);
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    onChange(e.target.value);
    if (e.target.value.trim()) {
      openDropdown();
    } else {
      setOpen(false);
    }
  };

  const handleSelect = (option: string) => {
    setQuery(option);
    onChange(option);
    setOpen(false);
    inputRef.current?.blur();
  };

  const handleClear = () => {
    setQuery("");
    onChange("");
    inputRef.current?.focus();
  };

  const highlight = (text: string, q: string) => {
    if (!q.trim()) return <span>{text}</span>;
    const regex = new RegExp(
      `(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
      "gi",
    );
    const parts = text.split(regex);
    return (
      <span>
        {parts.map((part, i) =>
          regex.test(part) ? (
            <mark
              key={i}
              className="bg-brand-soft text-brand-deep font-semibold rounded-sm px-0.5"
            >
              {part}
            </mark>
          ) : (
            <span key={i}>{part}</span>
          ),
        )}
      </span>
    );
  };

  const INPUT_BASE =
    "h-9 w-full rounded-md border border-border bg-card pl-8 pr-8 text-sm outline-none " +
    "focus:border-ring focus:ring-2 focus:ring-ring/30 transition-colors";

  return (
    <div className={`relative ${className ?? ""}`}>
      {/* Search icon */}
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />

      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={handleInput}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        autoComplete="off"
        className={INPUT_BASE}
      />

      {/* Clear button */}
      {query && (
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            handleClear();
          }}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Dropdown via portal */}
      {open &&
        popupPos &&
        createPortal(
          <div
            ref={popupRef}
            style={{
              position: "fixed",
              top: popupPos.top,
              left: popupPos.left,
              width: popupPos.width,
              zIndex: 9999,
            }}
            className="overflow-hidden rounded-lg border border-border bg-card shadow-elevated"
          >
            {suggestions.length === 0 ? (
              <div className="px-3 py-3 text-sm text-muted-foreground italic">
                No matches — press Enter to use "{query}"
              </div>
            ) : (
              <ul className="max-h-52 overflow-y-auto py-1">
                {suggestions.map((option) => (
                  <li key={option}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelect(option);
                      }}
                      className={`flex w-full items-center px-3 py-2 text-sm text-left transition-colors hover:bg-brand-soft hover:text-brand-deep ${
                        value === option
                          ? "bg-brand-soft text-brand-deep font-medium"
                          : "text-foreground"
                      }`}
                    >
                      {highlight(option, query)}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {/* Free text hint */}
            {query && !JOB_POSITIONS.includes(query) && (
              <div className="border-t border-border px-3 py-2">
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(query);
                  }}
                  className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                >
                  Use "
                  <span className="font-medium text-foreground">{query}</span>"
                  as custom position
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
