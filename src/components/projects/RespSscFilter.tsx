import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search } from "lucide-react";

interface RespSscFilterProps {
  label: string;
  values: string[];
  selectedValues: string[] | null;
  onChange: (values: string[] | null) => void;
}

interface PopupPosition {
  top: number;
  left: number;
}

export function RespSscFilter({
  label,
  values,
  selectedValues,
  onChange,
}: RespSscFilterProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [position, setPosition] = useState<PopupPosition | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const selected = useMemo(
    () => new Set(selectedValues ?? values),
    [selectedValues, values],
  );
  const filteredValues = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return query
      ? values.filter((value) =>
          (value || "(Blanks)").toLocaleLowerCase().includes(query),
        )
      : values;
  }, [search, values]);
  const allSelected = values.every((value) => selected.has(value));

  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPosition({
        top: Math.min(rect.bottom, window.innerHeight - 340),
        left: Math.max(8, Math.min(rect.right - 260, window.innerWidth - 268)),
      });
    };
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        !popupRef.current?.contains(event.target as Node) &&
        !buttonRef.current?.contains(event.target as Node)
      ) {
        setOpen(false);
        setSearch("");
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setSearch("");
      }
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const toggleValue = (value: string) => {
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onChange(next.size === values.length ? null : [...next]);
  };

  const toggleAll = () => onChange(allSelected ? [] : null);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Filter by ${label}`}
        aria-expanded={open}
        onClick={() => {
          if (buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            setPosition({
              top: Math.min(rect.bottom, window.innerHeight - 340),
              left: Math.max(
                8,
                Math.min(rect.right - 260, window.innerWidth - 268),
              ),
            });
          }
          setOpen((current) => {
            if (!current) setSearch("");
            return !current;
          });
        }}
        className={`absolute bottom-0 right-0.5 flex h-5 w-5 items-center justify-center rounded-sm ${
          selectedValues ? "bg-white/25" : "hover:bg-white/20"
        }`}
      >
        <ChevronDown className="h-3 w-3" />
      </button>
      {open &&
        position &&
        createPortal(
          <div
            ref={popupRef}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
            }}
            className="z-[100] w-[260px] rounded-md border border-border bg-card p-2 text-foreground shadow-xl"
          >
            <label className="relative block">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                autoFocus
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search"
                className="h-7 w-full rounded-sm border border-input bg-background pl-7 pr-2 text-xs outline-none focus:border-ring"
              />
            </label>
            <div className="mt-2 max-h-56 overflow-y-auto border-y border-border py-1">
              <label className="flex cursor-pointer items-center gap-2 px-1.5 py-1 text-xs hover:bg-muted">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="h-3.5 w-3.5 accent-primary"
                />
                <span>(Select All)</span>
              </label>
              {filteredValues.map((value) => (
                <label
                  key={value || "__blank__"}
                  className="flex cursor-pointer items-center gap-2 px-1.5 py-1 text-xs hover:bg-muted"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(value)}
                    onChange={() => toggleValue(value)}
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  <span className="truncate">{value || "(Blanks)"}</span>
                </label>
              ))}
              {filteredValues.length === 0 && (
                <p className="px-2 py-3 text-center text-xs text-muted-foreground">
                  No matches
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                  setSearch("");
                }}
                className="rounded border border-border px-2.5 py-1 text-xs hover:bg-muted"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setSearch("");
                }}
                className="rounded bg-primary px-2.5 py-1 text-xs text-primary-foreground hover:bg-primary/90"
              >
                Done
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
