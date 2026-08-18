// components/NarrativeEditor.tsx
// Rich-text note editor with Bold, Italic, Color, and Save.
// Uses contentEditable + execCommand for lightweight formatting (no heavy deps).
// Persists to localStorage under key  pc.narrative.<projectId>.<field>

import { useEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  Palette,
  Save,
  Pencil,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const COLORS = [
  { label: "Default", value: "inherit" },
  { label: "Red", value: "#c0392b" },
  { label: "Amber", value: "#d97706" },
  { label: "Green", value: "#16a34a" },
  { label: "Blue", value: "#2563eb" },
  { label: "Purple", value: "#7c3aed" },
  { label: "Gray", value: "#6b7280" },
];

interface NarrativeEditorProps {
  projectId: string;
  field: "results" | "nextSteps" | "criticalPoints";
  title: string;
  accent: string; // top-border colour class e.g. "bg-rag-green"
}

function storageKey(projectId: string, field: string) {
  return `pc.narrative.${projectId}.${field}`;
}

export function NarrativeEditor({
  projectId,
  field,
  title,
  accent,
}: NarrativeEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const [colorOpen, setColorOpen] = useState(false);

  // Load saved HTML from localStorage on mount
  useEffect(() => {
    const raw = localStorage.getItem(storageKey(projectId, field));
    if (editorRef.current) {
      editorRef.current.innerHTML = raw ?? "";
      setIsEmpty(!raw || editorRef.current.innerText.trim() === "");
    }
  }, [projectId, field]);

  const handleInput = () => {
    setIsEmpty(editorRef.current?.innerText.trim() === "");
  };

  const exec = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
  };

  const handleSave = () => {
    const html = editorRef.current?.innerHTML ?? "";
    localStorage.setItem(storageKey(projectId, field), html);
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleStartEdit = () => {
    setEditing(true);
    setTimeout(() => {
      editorRef.current?.focus();
      // Move cursor to end
      const range = document.createRange();
      const sel = window.getSelection();
      range.selectNodeContents(editorRef.current!);
      range.collapse(false);
      sel?.removeAllRanges();
      sel?.addRange(range);
    }, 50);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      {/* Accent top bar */}
      <div className={cn("h-1 w-full", accent)} />

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </h3>
        <div className="flex items-center gap-1.5">
          {saved && (
            <span className="flex items-center gap-1 text-xs font-medium text-rag-green animate-fade-in">
              <CheckCircle2 className="h-3.5 w-3.5" /> Saved
            </span>
          )}
          {editing ? (
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 rounded-md bg-brand px-2.5 py-1.5 text-xs font-medium text-white hover:bg-brand-deep transition-colors"
            >
              <Save className="h-3 w-3" /> Save
            </button>
          ) : (
            <button
              onClick={handleStartEdit}
              className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
            >
              <Pencil className="h-3 w-3" />
              {isEmpty ? "Add notes" : "Edit"}
            </button>
          )}
        </div>
      </div>

      {/* Toolbar — only shown while editing */}
      {editing && (
        <div className="flex items-center gap-1 border-b border-border bg-surface px-3 py-1.5">
          <ToolbarBtn onClick={() => exec("bold")} title="Bold">
            <Bold className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <ToolbarBtn onClick={() => exec("italic")} title="Italic">
            <Italic className="h-3.5 w-3.5" />
          </ToolbarBtn>
          <div className="relative">
            <ToolbarBtn
              onClick={() => setColorOpen((o) => !o)}
              title="Text color"
            >
              <Palette className="h-3.5 w-3.5" />
            </ToolbarBtn>
            {colorOpen && (
              <div className="absolute left-0 top-8 z-20 flex gap-1.5 rounded-lg border border-border bg-popover p-2 shadow-elevated">
                {COLORS.map((c) => (
                  <button
                    key={c.value}
                    title={c.label}
                    onClick={() => {
                      exec("foreColor", c.value);
                      setColorOpen(false);
                    }}
                    className="h-5 w-5 rounded-full border border-border transition-transform hover:scale-110"
                    style={{
                      background:
                        c.value === "inherit" ? "var(--color-text)" : c.value,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="ml-auto text-[10px] text-muted-foreground">
            Select text then apply formatting
          </div>
        </div>
      )}

      {/* Editor area */}
      <div className="relative min-h-[96px] px-4 py-3">
        {/* Placeholder */}
        {isEmpty && !editing && (
          <button
            onClick={handleStartEdit}
            className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground/60 italic hover:text-muted-foreground transition-colors cursor-text"
          >
            Click here to start typing…
          </button>
        )}
        <div
          ref={editorRef}
          contentEditable={editing}
          suppressContentEditableWarning
          onInput={handleInput}
          spellCheck
          className={cn(
            "min-h-[72px] text-sm leading-relaxed outline-none",
            editing
              ? "cursor-text [&:empty]:before:content-['Start_typing…'] [&:empty]:before:text-muted-foreground/50 [&:empty]:before:italic"
              : "cursor-default select-text",
            isEmpty && !editing ? "opacity-0 pointer-events-none" : "",
          )}
        />
      </div>
    </div>
  );
}

function ToolbarBtn({
  onClick,
  title,
  children,
}: {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }} // prevent blur
      title={title}
      className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
    >
      {children}
    </button>
  );
}
