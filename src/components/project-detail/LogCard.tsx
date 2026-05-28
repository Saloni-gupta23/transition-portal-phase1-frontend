// components/project-detail/LogCard.tsx

import { useState } from "react";
import { CheckCircle2, Loader2, Pencil, Plus, Save, X } from "lucide-react";
import { Button, Card } from "@/components/ui-kit";
import { cn } from "@/lib/utils";
import type { LogEntry } from "./types";
import { formatLogDate } from "./utils";

interface LogCardProps {
  title: string;
  accentDot: string;
  logs: LogEntry[];
  canAddEdit: boolean;
  authorName: string;
  onSave: (logs: LogEntry[]) => Promise<void>;
}

export function LogCard({
  title,
  accentDot,
  logs,
  canAddEdit,
  authorName,
  onSave,
}: LogCardProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [addingNew, setAddingNew] = useState(false);
  const [newContent, setNewContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAnim, setSavedAnim] = useState(false);

  const flashSaved = () => {
    setSavedAnim(true);
    setTimeout(() => setSavedAnim(false), 2000);
  };

  const handleAdd = async () => {
    if (!newContent.trim()) return;
    const entry: LogEntry = {
      id: Date.now().toString(),
      authorName,
      date: new Date().toISOString(),
      content: newContent.trim(),
    };
    setSaving(true);
    try {
      await onSave([entry, ...logs]);
      setNewContent("");
      setAddingNew(false);
      flashSaved();
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (id: string) => {
    if (!editContent.trim()) return;
    const updated = logs.map((l) =>
      l.id === id ? { ...l, content: editContent.trim() } : l
    );
    setSaving(true);
    try {
      await onSave(updated);
      setEditingId(null);
      flashSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            className={cn("h-2.5 w-2.5 shrink-0 rounded-full", accentDot)}
          />
          <h3 className="text-sm font-semibold">{title}</h3>
        </div>
        <div className="flex items-center gap-1.5">
          {savedAnim && (
            <span className="flex animate-fade-in items-center gap-1 text-xs text-rag-green">
              <CheckCircle2 className="h-3 w-3" /> Saved
            </span>
          )}
          {canAddEdit && !addingNew && (
            <button
              onClick={() => setAddingNew(true)}
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium transition-colors hover:bg-muted"
            >
              <Plus className="h-3 w-3" /> Edit/Add log
            </button>
          )}
        </div>
      </div>

      {/* New log input */}
      {addingNew && (
        <div className="border-b border-border bg-surface px-4 py-3">
          <textarea
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Write your log entry…"
            rows={3}
            autoFocus
            className="w-full resize-none rounded-md border border-border bg-card px-3 py-2 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/30"
          />
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              onClick={() => {
                setAddingNew(false);
                setNewContent("");
              }}
              className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted"
            >
              Cancel
            </button>
            <Button
              size="sm"
              onClick={handleAdd}
              disabled={saving || !newContent.trim()}
            >
              {saving ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Save className="h-3 w-3" />
              )}
              Save
            </Button>
          </div>
        </div>
      )}

      {/* Log list */}
      <div className="max-h-64 flex-1 divide-y divide-border overflow-y-auto">
        {logs.length === 0 && (
          <div className="flex items-center justify-center py-10 text-xs italic text-muted-foreground/50">
            No logs yet.
          </div>
        )}
        {logs.map((entry) => (
          <div key={entry.id} className="px-4 py-3">
            {/* Entry header row */}
            <div className="mb-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-foreground">
                  {entry.authorName || "—"}
                </span>
                {entry.date && (
                  <>
                    <span className="text-[10px] text-muted-foreground/40">
                      ·
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatLogDate(entry.date)}
                    </span>
                  </>
                )}
              </div>
              {canAddEdit &&
                (editingId === entry.id ? (
                  <button
                    onClick={() => setEditingId(null)}
                    className="rounded p-0.5 text-muted-foreground/40 transition-colors hover:bg-muted hover:text-muted-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setEditingId(entry.id);
                      setEditContent(entry.content);
                    }}
                    className="rounded p-0.5 text-muted-foreground/40 transition-colors hover:bg-muted hover:text-muted-foreground"
                    title="Edit this log"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                ))}
            </div>

            <div className="mb-2 border-t border-border/60" />

            {/* Content or edit textarea */}
            {editingId === entry.id ? (
              <div>
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  rows={3}
                  autoFocus
                  className="w-full resize-none rounded-md border border-border bg-card px-3 py-2 text-sm outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/30"
                />
                <div className="mt-1.5 flex justify-end gap-2">
                  <button
                    onClick={() => setEditingId(null)}
                    className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <Button
                    size="sm"
                    onClick={() => handleEdit(entry.id)}
                    disabled={saving || !editContent.trim()}
                  >
                    {saving ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Save className="h-3 w-3" />
                    )}
                    Save
                  </Button>
                </div>
              </div>
            ) : (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {entry.content}
              </p>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
