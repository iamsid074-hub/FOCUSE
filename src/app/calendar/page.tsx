"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Clock, Target } from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { Badge, Button, PageHeader, Surface } from "@/components/ui/primitives";
import {
  computeMinutesByDate,
  getDailyTargetForDate,
  isGenuineCompletedFocusSession,
  splitSessionAcrossLocalDays,
} from "@/lib/analytics/metrics";
import { cn } from "@/lib/cn";
import { formatDurationSeconds, formatMinutesReadable, toLocalDateKey } from "@/lib/format";
import type { FocusSession } from "@/lib/types";

export default function StudyCalendarPage() {
  const { workspace, setDailyGoalForDate } = useAppData();
  const [cursorMonth, setCursorMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDateKey, setSelectedDateKey] = useState(() => toLocalDateKey());
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(120);

  const minutesByDate = useMemo(
    () => computeMinutesByDate(workspace.sessions),
    [workspace.sessions]
  );

  const calendarDays = useMemo(() => {
    const year = cursorMonth.getFullYear();
    const month = cursorMonth.getMonth();
    const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ date: Date; key: string; inMonth: boolean }> = [];
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({ date: d, key: toLocalDateKey(d), inMonth: false });
    }
    for (let dNum = 1; dNum <= daysInMonth; dNum++) {
      const d = new Date(year, month, dNum);
      cells.push({ date: d, key: toLocalDateKey(d), inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const last = cells[cells.length - 1].date;
      const d = new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1);
      cells.push({ date: d, key: toLocalDateKey(d), inMonth: false });
    }
    return cells;
  }, [cursorMonth]);

  // Weekly overview for the current week containing selectedDateKey
  const weeklyOverview = useMemo(() => {
    const [y, m, d] = selectedDateKey.split("-").map(Number);
    const base = new Date(y, m - 1, d);
    const dow = (base.getDay() + 6) % 7;
    const monday = new Date(base);
    monday.setDate(base.getDate() - dow);

    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(monday);
      day.setDate(monday.getDate() + i);
      const key = toLocalDateKey(day);
      return {
        key,
        label: day.toLocaleDateString("en-US", { weekday: "short" }),
        dayNum: day.getDate(),
        minutes: Math.round(minutesByDate.get(key) ?? 0),
      };
    });
  }, [selectedDateKey, minutesByDate]);

  const selectedSessions = useMemo(() => {
    const entries: Array<{ session: FocusSession; secondsOnDay: number; isSplit: boolean }> = [];
    for (const s of workspace.sessions) {
      if (!isGenuineCompletedFocusSession(s)) continue;
      const slices = splitSessionAcrossLocalDays(s);
      const match = slices.find((sl) => sl.dateKey === selectedDateKey);
      if (match && match.seconds > 0) {
        entries.push({
          session: s,
          secondsOnDay: Math.round(match.seconds),
          isSplit: slices.length > 1,
        });
      }
    }
    return entries;
  }, [workspace.sessions, selectedDateKey]);

  const selectedScheduledTasks = useMemo(
    () =>
      workspace.tasks.filter(
        (t) =>
          (t.deadline && toLocalDateKey(t.deadline) === selectedDateKey) ||
          (t.completedAt && toLocalDateKey(t.completedAt) === selectedDateKey)
      ),
    [workspace.tasks, selectedDateKey]
  );

  const selectedMinutes = Math.round(minutesByDate.get(selectedDateKey) ?? 0);
  const selectedTarget = getDailyTargetForDate(
    selectedDateKey,
    workspace.dailyGoals,
    workspace.settings
  );
  const selectedPercent =
    selectedTarget > 0 ? Math.min(100, Math.round((selectedMinutes / selectedTarget) * 100)) : 0;

  const todayKey = toLocalDateKey();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Study Calendar"
        subtitle="Inspect daily focus intensity, completed sessions, and scheduled task deadlines."
      />

      {/* Weekly Overview Strip */}
      <Surface className="p-3 sm:p-4">
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {weeklyOverview.map((d) => {
            const active = d.key === selectedDateKey;
            return (
              <button
                key={d.key}
                onClick={() => setSelectedDateKey(d.key)}
                className={cn(
                  "flex flex-col items-center rounded-2xl py-2.5 px-1 transition cursor-pointer",
                  active ? "bg-accent-solid text-accent-solid-fg" : "hover:bg-elevated"
                )}
              >
                <span className="text-[10px] uppercase opacity-75">{d.label}</span>
                <span className="mt-0.5 text-sm font-semibold tabular-nums">{d.dayNum}</span>
                <span className="mt-0.5 text-[10px] tabular-nums opacity-80">
                  {d.minutes > 0 ? `${d.minutes}m` : "—"}
                </span>
              </button>
            );
          })}
        </div>
      </Surface>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Monthly Calendar Grid */}
        <Surface className="p-4 sm:p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold tracking-tight">
              {cursorMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </h2>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const now = new Date();
                  setCursorMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDateKey(todayKey);
                }}
              >
                Today
              </Button>
              <button
                onClick={() =>
                  setCursorMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                  )
                }
                aria-label="Previous month"
                className="rounded-full border border-border-subtle p-2 hover:bg-elevated cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() =>
                  setCursorMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                  )
                }
                aria-label="Next month"
                className="rounded-full border border-border-subtle p-2 hover:bg-elevated cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-[11px] font-medium text-text-tertiary mb-2">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {calendarDays.map((cell) => {
              const mins = Math.round(minutesByDate.get(cell.key) ?? 0);
              const dueCount = workspace.tasks.filter(
                (t) => t.deadline && toLocalDateKey(t.deadline) === cell.key
              ).length;
              const isSelected = cell.key === selectedDateKey;
              const isToday = cell.key === todayKey;

              return (
                <button
                  key={cell.key}
                  onClick={() => setSelectedDateKey(cell.key)}
                  className={cn(
                    "flex flex-col justify-between rounded-2xl border p-1.5 sm:p-2 text-left min-h-[54px] sm:min-h-[68px] transition cursor-pointer",
                    !cell.inMonth && "opacity-35",
                    isSelected
                      ? "border-accent-solid bg-elevated"
                      : "border-border-subtle hover:bg-elevated/50",
                    isToday && !isSelected && "border-border-strong"
                  )}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={cn(
                        "text-xs tabular-nums",
                        isToday ? "font-bold text-text-primary" : "text-text-secondary"
                      )}
                    >
                      {cell.date.getDate()}
                    </span>
                    {dueCount > 0 ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" title={`${dueCount} task(s)`} />
                    ) : null}
                  </div>
                  {mins > 0 ? (
                    <span className="mt-1 rounded-full bg-accent-solid/12 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-medium tabular-nums text-text-primary truncate max-w-full">
                      {mins}m
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </Surface>

        {/* Selected Day Details */}
        <Surface className="p-5 lg:col-span-4 space-y-5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
              Selected Day
            </p>
            <h3 className="mt-1 text-base font-semibold">{selectedDateKey}</h3>
          </div>

          <div className="rounded-2xl bg-elevated p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-text-secondary">
                <Target className="h-3.5 w-3.5" />
                Daily Study Goal
              </span>
              <button
                onClick={() => {
                  setGoalInput(selectedTarget);
                  setEditingGoal((p) => !p);
                }}
                className="text-[11px] text-text-secondary hover:text-text-primary cursor-pointer"
              >
                {editingGoal ? "Close" : "Edit"}
              </button>
            </div>
            <p className="text-sm font-semibold tabular-nums">
              {formatMinutesReadable(selectedMinutes)} / {formatMinutesReadable(selectedTarget)} (
              {selectedPercent}%)
            </p>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
              <div
                className="h-full rounded-full bg-accent-solid"
                style={{ width: `${selectedPercent}%` }}
              />
            </div>

            {editingGoal ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setDailyGoalForDate(selectedDateKey, goalInput);
                  setEditingGoal(false);
                }}
                className="mt-2 flex items-center gap-2 pt-2"
              >
                <input
                  type="number"
                  min={15}
                  max={720}
                  step={15}
                  value={goalInput}
                  onChange={(e) => setGoalInput(Number(e.target.value))}
                  className="h-8 w-24 rounded-lg border border-border-subtle bg-surface px-2 text-xs text-text-primary"
                />
                <Button size="sm" type="submit">
                  Save
                </Button>
              </form>
            ) : null}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
              Sessions ({selectedSessions.length})
            </p>
            {selectedSessions.length === 0 ? (
              <p className="mt-2 text-xs text-text-secondary">No completed sessions on this day.</p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {selectedSessions.map(({ session: s, secondsOnDay, isSplit }) => {
                  const task = workspace.tasks.find((t) => t.id === s.taskId);
                  return (
                    <li
                      key={s.id}
                      className="flex items-center justify-between rounded-xl border border-border-subtle px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-text-primary">
                          {task ? task.title : s.subject}
                        </p>
                        <p className="text-[11px] text-text-tertiary">
                          {s.mode.replace("_", " ")}
                          {isSplit ? " · split across midnight" : ""}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono text-text-secondary tabular-nums shrink-0">
                        <Clock className="h-3 w-3" />
                        {formatDurationSeconds(secondsOnDay)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
              Tasks & Deadlines ({selectedScheduledTasks.length})
            </p>
            {selectedScheduledTasks.length === 0 ? (
              <p className="mt-2 text-xs text-text-secondary">No tasks scheduled for this date.</p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {selectedScheduledTasks.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle px-3 py-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <CheckCircle2
                        className={cn(
                          "h-3.5 w-3.5 shrink-0",
                          t.status === "completed" ? "text-emerald-400" : "text-text-tertiary"
                        )}
                      />
                      <span className="truncate">{t.title}</span>
                    </span>
                    <Badge>{t.status === "completed" ? "Done" : t.priority}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Surface>
      </div>
    </div>
  );
}
