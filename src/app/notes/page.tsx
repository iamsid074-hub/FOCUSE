"use client";

import React, { useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, FileText, Pin, Plus, Search, Tag, Trash2, Zap } from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { Badge, Button, EmptyState, PageHeader, Surface } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { formatDisplayDate } from "@/lib/format";
import type { Note, Task } from "@/lib/types";

function NoteEditor({
  note,
  tasks,
  onUpdate,
  onDelete,
  onBackMobile,
}: {
  note: Note;
  tasks: Task[];
  onUpdate: (id: string, patch: Partial<Note>) => void;
  onDelete: (id: string) => void;
  onBackMobile: () => void;
}) {
  const [mode, setMode] = useState<"edit" | "preview" | "split">("edit");
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [tagsRaw, setTagsRaw] = useState(note.tags.join(", "));
  const [taskId, setTaskId] = useState<string>(note.taskId ?? "");
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const debounceRef = useRef<number | null>(null);

  const scheduleAutosave = (next: {
    title: string;
    content: string;
    tagsRaw: string;
    taskId: string;
  }) => {
    setSaveState("saving");
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      const parsedTags = next.tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      onUpdate(note.id, {
        title: next.title.trim() || "Untitled Note",
        content: next.content,
        tags: parsedTags,
        taskId: next.taskId || null,
      });
      setSaveState("saved");
    }, 350);
  };

  return (
    <div className="flex flex-1 flex-col gap-4">
      {/* Note Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={onBackMobile}
            className="inline-flex lg:hidden items-center gap-1 rounded-full bg-elevated px-3 py-1.5 text-xs font-medium text-text-primary cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Notes
          </button>

          <div className="inline-flex rounded-full border border-border-subtle bg-elevated p-0.5">
            {(["edit", "split", "preview"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium capitalize cursor-pointer",
                  m === "split" && "hidden md:inline-block",
                  mode === m
                    ? "bg-surface text-text-primary shadow-sm"
                    : "text-text-secondary hover:text-text-primary"
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-text-tertiary">
            {saveState === "saving" ? "Saving..." : "Saved"}
          </span>
          <button
            onClick={() => onUpdate(note.id, { isPinned: !note.isPinned })}
            className={cn(
              "rounded-full border px-3 py-1 text-xs inline-flex items-center gap-1 cursor-pointer",
              note.isPinned
                ? "border-border-strong bg-elevated text-text-primary"
                : "border-border-subtle text-text-secondary"
            )}
          >
            <Pin className="h-3 w-3" />
            {note.isPinned ? "Pinned" : "Pin"}
          </button>
          <button
            onClick={() => onDelete(note.id)}
            aria-label="Delete note"
            className="rounded-full p-2 text-text-tertiary hover:bg-rose-500/12 hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Title & Metadata */}
      <input
        type="text"
        value={title}
        onChange={(e) => {
          const val = e.target.value;
          setTitle(val);
          scheduleAutosave({ title: val, content, tagsRaw, taskId });
        }}
        placeholder="Note title"
        className="w-full bg-transparent text-xl font-semibold tracking-tight text-text-primary focus:outline-none"
      />

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="flex items-center gap-2 rounded-full border border-border-subtle bg-elevated px-4 py-2">
          <Tag className="h-3.5 w-3.5 text-text-tertiary shrink-0" />
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => {
              const val = e.target.value;
              setTagsRaw(val);
              scheduleAutosave({ title, content, tagsRaw: val, taskId });
            }}
            placeholder="Tags (comma-separated)"
            className="w-full bg-transparent text-xs text-text-primary focus:outline-none"
          />
        </div>
        <select
          value={taskId}
          onChange={(e) => {
            const val = e.target.value;
            setTaskId(val);
            scheduleAutosave({ title, content, tagsRaw, taskId: val });
          }}
          aria-label="Link note to task"
          className="rounded-full border border-border-subtle bg-elevated px-4 py-2 text-xs text-text-primary"
        >
          <option value="">No linked task</option>
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>
              Task: {t.title}
            </option>
          ))}
        </select>
      </div>

      {/* Editor / Preview Area */}
      <div
        className={cn(
          "grid flex-1 gap-4",
          mode === "split" ? "md:grid-cols-2" : "grid-cols-1"
        )}
      >
        {mode !== "preview" ? (
          <textarea
            value={content}
            onChange={(e) => {
              const val = e.target.value;
              setContent(val);
              scheduleAutosave({ title, content: val, tagsRaw, taskId });
            }}
            placeholder="Write in Markdown..."
            className="min-h-[300px] sm:min-h-[340px] w-full resize-none rounded-2xl border border-border-subtle bg-elevated/50 p-4 font-mono text-xs leading-relaxed text-text-primary focus:border-border-strong focus:outline-none"
          />
        ) : null}

        {mode !== "edit" ? (
          <div className="min-h-[300px] sm:min-h-[340px] overflow-y-auto rounded-2xl border border-border-subtle bg-canvas/40 p-4 text-sm leading-relaxed text-text-primary [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:mt-3 [&_h2]:text-base [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:rounded [&_code]:bg-elevated [&_code]:px-1 [&_code]:font-mono [&_code]:text-xs [&_p]:my-2">
            {content.trim() ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
            ) : (
              <p className="text-xs text-text-tertiary">Markdown preview appears here.</p>
            )}
          </div>
        ) : null}
      </div>

      {note.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {note.tags.map((tag) => (
            <Badge key={tag}>#{tag}</Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function NotesPage() {
  const { workspace, createNote, updateNote, deleteNote } = useAppData();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<string>("all");

  const allTags = useMemo(() => {
    const set = new Set<string>();
    workspace.notes.forEach((n) => n.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [workspace.notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...workspace.notes]
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      })
      .filter((n) => {
        if (tagFilter !== "all" && !n.tags.includes(tagFilter)) return false;
        if (
          q &&
          !n.title.toLowerCase().includes(q) &&
          !n.content.toLowerCase().includes(q) &&
          !n.tags.some((t) => t.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      });
  }, [workspace.notes, search, tagFilter]);

  const selectedNote =
    workspace.notes.find((n) => n.id === selectedId) ?? filteredNotes[0] ?? null;

  const handleCreateNote = () => {
    const created = createNote({
      title: "Untitled Note",
      content: "",
      tags: [],
    });
    setSelectedId(created.id);
    setMobileShowEditor(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notes"
        subtitle="Markdown study notes, pinned references, and quick captures."
        actions={
          <Button onClick={handleCreateNote}>
            <Plus className="h-4 w-4" />
            New Note
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar List (hidden on mobile when viewing editor) */}
        <Surface
          className={cn(
            "flex-col p-4 lg:col-span-4 max-h-[75vh]",
            mobileShowEditor && selectedNote ? "hidden lg:flex" : "flex"
          )}
        >
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-tertiary" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes & tags..."
                className="h-10 w-full rounded-full border border-border-subtle bg-elevated pl-9 pr-4 text-xs text-text-primary placeholder:text-text-tertiary focus:outline-none"
              />
            </div>

            {allTags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setTagFilter("all")}
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer",
                    tagFilter === "all"
                      ? "bg-accent-solid text-accent-solid-fg"
                      : "bg-elevated text-text-secondary"
                  )}
                >
                  All
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setTagFilter(tag)}
                    className={cn(
                      "rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer",
                      tagFilter === tag
                        ? "bg-accent-solid text-accent-solid-fg"
                        : "bg-elevated text-text-secondary"
                    )}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="mt-4 flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredNotes.length === 0 ? (
              <p className="py-8 text-center text-xs text-text-secondary">
                No notes yet. Create one or press ⌘J to quick-capture.
              </p>
            ) : (
              filteredNotes.map((note) => (
                <button
                  key={note.id}
                  onClick={() => {
                    setSelectedId(note.id);
                    setMobileShowEditor(true);
                  }}
                  className={cn(
                    "w-full rounded-2xl p-3.5 text-left transition-colors cursor-pointer",
                    selectedNote?.id === note.id
                      ? "bg-elevated border border-border-strong"
                      : "hover:bg-elevated/50 border border-transparent"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-text-primary">{note.title}</p>
                    <div className="flex items-center gap-1 shrink-0">
                      {note.isQuickCapture ? (
                        <Zap className="h-3 w-3 text-amber-400" />
                      ) : null}
                      {note.isPinned ? <Pin className="h-3 w-3 text-text-secondary" /> : null}
                    </div>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-text-secondary">
                    {note.content || "Empty note"}
                  </p>
                  <p className="mt-1.5 text-[10px] text-text-tertiary">
                    {formatDisplayDate(note.updatedAt, workspace.settings.dateFormat)}
                  </p>
                </button>
              ))
            )}
          </div>
        </Surface>

        {/* Markdown Editor & Preview */}
        <Surface
          className={cn(
            "flex-col p-4 sm:p-5 lg:col-span-8 min-h-[520px]",
            mobileShowEditor || !selectedNote ? "flex" : "hidden lg:flex"
          )}
        >
          {!selectedNote ? (
            <div className="my-auto">
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="Select or create a note"
                description="Write structured Markdown notes, tag concepts, and link notes directly to your study tasks."
                action={
                  <Button size="sm" onClick={handleCreateNote}>
                    <Plus className="h-3.5 w-3.5" />
                    Create Note
                  </Button>
                }
              />
            </div>
          ) : (
            <NoteEditor
              key={selectedNote.id}
              note={selectedNote}
              tasks={workspace.tasks}
              onUpdate={updateNote}
              onBackMobile={() => setMobileShowEditor(false)}
              onDelete={(id) => {
                setSelectedId(null);
                setMobileShowEditor(false);
                deleteNote(id);
              }}
            />
          )}
        </Surface>
      </div>
    </div>
  );
}
