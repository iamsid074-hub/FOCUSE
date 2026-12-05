"use client";

import React, { useState } from "react";
import { Zap, Check } from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { useTimer } from "@/components/providers/TimerProvider";
import { Button, Modal } from "@/components/ui/primitives";

export function QuickCaptureDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { workspace, createNote } = useAppData();
  const { timer } = useTimer();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagInput, setTagInput] = useState("quick-capture");
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !title.trim()) return;
    const tags = tagInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    createNote({
      title: title.trim() || `Quick Note (${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})`,
      content: content.trim(),
      tags,
      taskId: timer.taskId,
      isQuickCapture: true,
    });

    setTitle("");
    setContent("");
    setSavedNotice(true);
    window.setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 550);
  };

  const activeTask = workspace.tasks.find((t) => t.id === timer.taskId);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Capture"
      subtitle="Save a thought or concept without interrupting your session."
    >
      <form onSubmit={handleSave} className="space-y-3.5">
        {activeTask ? (
          <div className="rounded-2xl bg-elevated px-4 py-2.5 text-xs text-text-secondary">
            Linked to task: <span className="font-medium text-text-primary">{activeTask.title}</span>
          </div>
        ) : null}

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional)"
          className="w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:border-border-strong focus:outline-none"
        />

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={5}
          autoFocus
          placeholder="Capture your thought, formula, or reminder (Markdown supported)..."
          className="w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-3 text-sm text-text-primary placeholder:text-text-tertiary focus:border-border-strong focus:outline-none"
        />

        <input
          type="text"
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          placeholder="Tags separated by commas"
          className="w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-xs text-text-primary placeholder:text-text-tertiary focus:border-border-strong focus:outline-none"
        />

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            {savedNotice ? <Check className="h-4 w-4" /> : <Zap className="h-4 w-4" />}
            {savedNotice ? "Saved" : "Save Note"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
