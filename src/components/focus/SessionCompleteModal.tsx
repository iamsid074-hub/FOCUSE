"use client";

import React, { useState } from "react";
import { CheckCircle2, Star } from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { useTimer } from "@/components/providers/TimerProvider";
import { Button, Modal } from "@/components/ui/primitives";
import { formatDurationSeconds } from "@/lib/format";

export function SessionCompleteModal() {
  const { workspace } = useAppData();
  const { pendingSummary, commitPendingSummary, closePendingSummary, discardPendingSummary } =
    useTimer();
  const [rating, setRating] = useState<number>(4);
  const [notes, setNotes] = useState("");

  if (!pendingSummary) return null;

  const task = workspace.tasks.find((t) => t.id === pendingSummary.taskId);
  const isStopwatch = pendingSummary.mode === "stopwatch";
  const countsTowardAnalytics = pendingSummary.completionStatus === "completed";
  const alreadySaved = Boolean(pendingSummary.savedSessionId);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    commitPendingSummary(rating, notes.trim());
    setNotes("");
    setRating(4);
  };

  return (
    <Modal
      open={Boolean(pendingSummary)}
      onClose={alreadySaved ? closePendingSummary : discardPendingSummary}
      title={
        isStopwatch
          ? "Save Stopwatch Session"
          : countsTowardAnalytics
          ? "Focus Session Completed"
          : "Session Ended Early"
      }
      subtitle={
        isStopwatch && !alreadySaved
          ? "Save this stopwatch session to count it toward your analytics, history, and streak."
          : countsTowardAnalytics
          ? "Saved automatically to your history, analytics, and streak."
          : "Partial sessions are logged for your records without inflating analytics."
      }
    >
      <form onSubmit={handleSave} className="space-y-5">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-2xl bg-elevated p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-text-tertiary">Focused</p>
            <p className="mt-1 text-base sm:text-lg font-semibold tabular-nums text-text-primary">
              {formatDurationSeconds(pendingSummary.actualDurationSec)}
            </p>
          </div>
          <div className="rounded-2xl bg-elevated p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-text-tertiary">
              {isStopwatch ? "Mode" : "Planned"}
            </p>
            <p className="mt-1 text-base sm:text-lg font-semibold tabular-nums text-text-primary">
              {isStopwatch ? "Stopwatch" : formatDurationSeconds(pendingSummary.plannedDurationSec)}
            </p>
          </div>
          <div className="rounded-2xl bg-elevated p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-text-tertiary">Distractions</p>
            <p className="mt-1 text-base sm:text-lg font-semibold tabular-nums text-text-primary">
              {pendingSummary.distractionCount}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border-subtle px-4 py-2.5 text-xs text-text-secondary">
          <span className="text-text-tertiary">Task: </span>
          <span className="font-medium text-text-primary">
            {task ? task.title : "Unlinked Focus Session"}
          </span>
        </div>

        <div>
          <label className="block text-xs font-medium text-text-secondary">
            How focused did you feel? (optional)
          </label>
          <div className="mt-2 flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setRating(num)}
                className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                  rating >= num
                    ? "border-amber-400/40 bg-amber-400/15 text-amber-400"
                    : "border-border-subtle bg-elevated text-text-tertiary hover:text-text-secondary"
                }`}
                aria-label={`Rate ${num} out of 5`}
              >
                <Star className="h-4 w-4 fill-current" />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-text-secondary">
            Session reflection (optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="What did you finish, or what should you pick up next?"
            className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-3 text-sm text-text-primary placeholder:text-text-tertiary focus:border-border-strong focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={discardPendingSummary}>
            Discard
          </Button>
          <Button type="submit">
            <CheckCircle2 className="h-4 w-4" />
            Save Session
          </Button>
        </div>
      </form>
    </Modal>
  );
}
