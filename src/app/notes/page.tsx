"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowLeft,
  Eye,
  FileText,
  Pencil,
  Pin,
  Plus,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
  Zap,
} from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { LiquidMenu } from "@/components/ui/LiquidMenu";
import { LiquidSelect } from "@/components/ui/LiquidSelect";
import { Badge, Button, EmptyState, PageHeader, Surface } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { formatDisplayDate } from "@/lib/format";
import type { Note, Task } from "@/lib/types";

function NoteEditor({
  note,
  tasks,
  dateFormat,
  onUpdate,
  onDelete,
  onBackMobile,
}: {
  note: Note;
  tasks: Task[];
  dateFormat: "MMM d, yyyy" | "dd/MM/yyyy" | "yyyy-MM-dd";
  onUpdate: (id: string, patch: Partial<Note>) => void;
  onDelete: (id: string) => void;
  onBackMobile: () => void;
}) {
  const [previewMode, setPreviewMode] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [tagsRaw, setTagsRaw] = useState(note.tags.join(", "));
  const [taskId, setTaskId] = useState<string>(note.taskId ?? "");
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const debounceRef = useRef<number | null>(null);
  const pendingDraftRef = useRef<{
    title: string;
    content: string;
    tagsRaw: string;
    taskId: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
      const pending = pendingDraftRef.current;
      if (pending) {
        pendingDraftRef.current = null;
        const parsedTags = pending.tagsRaw
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
        onUpdate(note.id, {
          title: pending.title.trim() || "Untitled Note",
          content: pending.content,
          tags: parsedTags,
          taskId: pending.taskId || null,
        });
      }
    };
  }, [note.id, onUpdate]);

  const scheduleAutosave = (next: {
    title: string;
    content: string;
    tagsRaw: string;
    taskId: string;
  }) => {
    pendingDraftRef.current = next;
    setSaveState("saving");
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      pendingDraftRef.current = null;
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

  const linkedTask = tasks.find((t) => t.id === taskId);

  return (
    <div className="flex flex-1 flex-col">
      {/* Calm Minimal Top Bar */}
      <div className="flex items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-2.5">
          <button
            onClick={onBackMobile}
            className="inline-flex lg:hidden items-center gap-1 rounded-full bg-elevated px-3 py-1.5 text-xs font-medium text-text-primary cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Notes
          </button>
          <span className="text-[11px] text-text-tertiary">
            {saveState === "saving" ? "Saving..." : "Saved"}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Desktop inline actions */}
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              onClick={() => setPreviewMode((p) => !p)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition cursor-pointer",
                previewMode
                  ? "bg-elevated text-text-primary"
                  : "text-text-secondary hover:bg-elevated/70 hover:text-text-primary"
              )}
              title={previewMode ? "Switch to writing" : "Preview Markdown"}
            >
              {previewMode ? <Pencil className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{previewMode ? "Edit" : "Preview"}</span>
            </button>

            <button
              onClick={() => setShowOptions((p) => !p)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition cursor-pointer",
                showOptions
                  ? "bg-elevated text-text-primary"
                  : "text-text-secondary hover:bg-elevated/70 hover:text-text-primary"
              )}
              title="Tags & Linked Task"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Organize</span>
            </button>

            <button
              onClick={() => onUpdate(note.id, { isPinned: !note.isPinned })}
              aria-label={note.isPinned ? "Unpin note" : "Pin note"}
              title={note.isPinned ? "Unpin" : "Pin note"}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-full transition cursor-pointer",
                note.isPinned
                  ? "bg-elevated text-amber-400"
                  : "text-text-tertiary hover:bg-elevated/70 hover:text-text-primary"
              )}
            >
              <Pin className="h-3.5 w-3.5" />
            </button>

            <button
              onClick={() => onDelete(note.id)}
              aria-label="Delete note"
              title="Delete note"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-text-tertiary hover:bg-rose-500/12 hover:text-rose-400 transition cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Mobile 3-line menu */}
          <div className="sm:hidden">
            <LiquidMenu
              ariaLabel="Note actions"
              items={[
                {
                  id: "preview",
                  label: previewMode ? "Switch to Edit" : "Preview Markdown",
                  icon: previewMode ? <Pencil className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />,
                  active: previewMode,
                  onClick: () => setPreviewMode((p) => !p),
                },
                {
                  id: "organize",
                  label: showOptions ? "Hide Tags & Task" : "Organize (Tags & Task)",
                  icon: <SlidersHorizontal className="h-3.5 w-3.5" />,
                  active: showOptions,
                  onClick: () => setShowOptions((p) => !p),
                },
                {
                  id: "pin",
                  label: note.isPinned ? "Unpin Note" : "Pin Note",
                  icon: <Pin className="h-3.5 w-3.5" />,
                  active: note.isPinned,
                  onClick: () => onUpdate(note.id, { isPinned: !note.isPinned }),
                },
                {
                  id: "delete",
                  label: "Delete Note",
                  icon: <Trash2 className="h-3.5 w-3.5" />,
                  tone: "danger",
                  onClick: () => onDelete(note.id),
                },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Optional Organize Drawer (Tags & Linked Task — tucked away until clicked) */}
      {showOptions ? (
        <div className="mb-5 grid gap-2.5 rounded-2xl bg-elevated/70 p-3 sm:grid-cols-2">
          <div className="flex items-center gap-2 rounded-full bg-surface px-3.5 py-2">
            <Tag className="h-3.5 w-3.5 text-text-tertiary shrink-0" />
            <input
              type="text"
              value={tagsRaw}
              onChange={(e) => {
                const val = e.target.value;
                setTagsRaw(val);
                scheduleAutosave({ title, content, tagsRaw: val, taskId });
              }}
              placeholder="Tags (e.g. physics, chapter-2)"
              className="w-full bg-transparent text-xs text-text-primary placeholder:text-text-tertiary focus:outline-none"
            />
          </div>
          <LiquidSelect
            size="sm"
            fullWidth
            value={taskId}
            onChange={(val) => {
              setTaskId(val);
              scheduleAutosave({ title, content, tagsRaw, taskId: val });
            }}
            ariaLabel="Link note to task"
            options={[
              { value: "", label: "No linked task" },
              ...tasks.map((t) => ({ value: t.id, label: `Task: ${t.title}` })),
            ]}
          />
        </div>
      ) : null}

      {/* Apple Notes Document Surface */}
      <div className="flex flex-1 flex-col">
        <input
          type="text"
          value={title}
          onChange={(e) => {
            const val = e.target.value;
            setTitle(val);
            scheduleAutosave({ title: val, content, tagsRaw, taskId });
          }}
          placeholder="Untitled Note"
          className="w-full bg-transparent text-2xl sm:text-[26px] font-semibold tracking-tight text-text-primary placeholder:text-text-tertiary focus:outline-none"
        />

        {/* Quiet Metadata Line */}
        <div className="mt-1.5 mb-5 flex flex-wrap items-center gap-2 text-[11px] text-text-tertiary">
          <span>{formatDisplayDate(note.updatedAt, dateFormat)}</span>
          {linkedTask ? <span>· {linkedTask.title}</span> : null}
          {note.tags.map((tag) => (
            <Badge key={tag}>#{tag}</Badge>
          ))}
        </div>

        {/* Borderless Writing / Reading Area */}
        {!previewMode ? (
          <textarea
            value={content}
            onChange={(e) => {
              const val = e.target.value;
              setContent(val);
              scheduleAutosave({ title, content: val, tagsRaw, taskId });
            }}
            placeholder="Start writing your thoughts..."
            className="min-h-[380px] w-full flex-1 resize-none bg-transparent font-sans text-[15px] leading-7 text-text-primary placeholder:text-text-tertiary/70 focus:outline-none"
          />
        ) : (
          <div className="min-h-[380px] flex-1 overflow-y-auto text-[15px] leading-7 text-text-primary [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:rounded-md [&_code]:bg-elevated [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_p]:my-2.5">
            {content.trim() ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
            ) : (
              <p className="text-sm text-text-tertiary">Nothing written yet.</p>
            )}
          </div>
        )}
      </div>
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
    <div className="space-y-5">
      <PageHeader
        title="Notes"
        subtitle="Simple, distraction-free study notes."
        actions={
          <Button onClick={handleCreateNote}>
            <Plus className="h-4 w-4" />
            New Note
          </Button>
        }
      />

      {/* Unified Calm Apple Notes Split Canvas */}
      <Surface className="grid overflow-hidden lg:grid-cols-12 min-h-[600px]">
        {/* Left Notes List */}
        <div
          className={cn(
            "flex-col border-b lg:border-b-0 lg:border-r border-border-subtle bg-canvas/20 p-4 lg:col-span-4 max-h-[75vh]",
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
                placeholder="Search notes..."
                className="h-9 w-full rounded-full bg-elevated pl-9 pr-4 text-xs text-text-primary placeholder:text-text-tertiary focus:outline-none"
              />
            </div>

            {allTags.length > 0 ? (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  onClick={() => setTagFilter("all")}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer transition",
                    tagFilter === "all"
                      ? "bg-accent-solid text-accent-solid-fg"
                      : "bg-elevated/80 text-text-secondary hover:text-text-primary"
                  )}
                >
                  All
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setTagFilter(tag)}
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer transition",
                      tagFilter === tag
                        ? "bg-accent-solid text-accent-solid-fg"
                        : "bg-elevated/80 text-text-secondary hover:text-text-primary"
                    )}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="mt-4 flex-1 overflow-y-auto space-y-1 pr-0.5">
            {filteredNotes.length === 0 ? (
              <p className="py-10 text-center text-xs text-text-secondary">
                No notes yet. Tap New Note to start writing.
              </p>
            ) : (
              filteredNotes.map((note) => {
                const isSelected = selectedNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    onClick={() => {
                      setSelectedId(note.id);
                      setMobileShowEditor(true);
                    }}
                    className={cn(
                      "w-full rounded-2xl px-3.5 py-3 text-left transition-colors cursor-pointer",
                      isSelected ? "bg-elevated" : "hover:bg-elevated/45"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-text-primary">
                        {note.title}
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        {note.isQuickCapture ? (
                          <Zap className="h-3 w-3 text-amber-400" />
                        ) : null}
                        {note.isPinned ? (
                          <Pin className="h-3 w-3 text-amber-400" />
                        ) : null}
                      </div>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-text-secondary">
                      {note.content.trim() || "No additional text"}
                    </p>
                    <p className="mt-1 text-[10px] text-text-tertiary">
                      {formatDisplayDate(note.updatedAt, workspace.settings.dateFormat)}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Editor Sheet */}
        <div
          className={cn(
            "flex-col p-5 sm:p-7 lg:col-span-8",
            mobileShowEditor || !selectedNote ? "flex" : "hidden lg:flex"
          )}
        >
          {!selectedNote ? (
            <div className="my-auto">
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="No note selected"
                description="Create a note to capture key concepts, formulas, or lecture takeaways."
                action={
                  <Button size="sm" onClick={handleCreateNote}>
                    <Plus className="h-3.5 w-3.5" />
                    New Note
                  </Button>
                }
              />
            </div>
          ) : (
            <NoteEditor
              key={selectedNote.id}
              note={selectedNote}
              tasks={workspace.tasks}
              dateFormat={workspace.settings.dateFormat}
              onUpdate={updateNote}
              onBackMobile={() => setMobileShowEditor(false)}
              onDelete={(id) => {
                setSelectedId(null);
                setMobileShowEditor(false);
                deleteNote(id);
              }}
            />
          )}
        </div>
      </Surface>
    </div>
  );
}
