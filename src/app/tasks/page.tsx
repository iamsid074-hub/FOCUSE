"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Circle,
  Edit3,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { useTimer } from "@/components/providers/TimerProvider";
import { Button, EmptyState, Modal, PageHeader, Surface } from "@/components/ui/primitives";
import { computeDashboardAndAnalytics } from "@/lib/analytics/metrics";
import { cn } from "@/lib/cn";
import { formatDisplayDate, formatMinutesReadable, toLocalDateKey } from "@/lib/format";
import type { RecurrenceRule, Task, TaskPriority } from "@/lib/types";

type TaskView = "today" | "upcoming" | "completed" | "all";

const PRIORITY_DOT: Record<TaskPriority, string | null> = {
  low: null,
  medium: null,
  high: "bg-amber-400",
  urgent: "bg-rose-400",
};

export default function TasksPage() {
  const router = useRouter();
  const {
    workspace,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    setDailyGoalForDate,
    updateSettings,
  } = useAppData();
  const { setTaskId, start } = useTimer();

  const [view, setView] = useState<TaskView>("today");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalMinutesInput, setGoalMinutesInput] = useState(workspace.settings.dailyGoalMinutes);

  // Task form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("General");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [deadline, setDeadline] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>("daily");

  const todayKey = toLocalDateKey();
  const stats = useMemo(
    () =>
      computeDashboardAndAnalytics(
        workspace.sessions,
        workspace.tasks,
        workspace.dailyGoals,
        workspace.settings,
        "7d"
      ),
    [workspace.sessions, workspace.tasks, workspace.dailyGoals, workspace.settings]
  );

  const subjects = useMemo(() => {
    const set = new Set<string>(["General"]);
    workspace.tasks.forEach((t) => {
      if (t.subject) set.add(t.subject);
    });
    return Array.from(set);
  }, [workspace.tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.tasks.filter((t) => {
      if (view === "completed" && t.status !== "completed") return false;
      if (view === "today") {
        if (t.status === "completed") return false;
        if (t.deadline && toLocalDateKey(t.deadline) > todayKey) return false;
      }
      if (view === "upcoming") {
        if (t.status === "completed") return false;
        if (!t.deadline || toLocalDateKey(t.deadline) <= todayKey) return false;
      }
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (subjectFilter !== "all" && t.subject !== subjectFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.description.toLowerCase().includes(q) &&
        !t.subject.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [workspace.tasks, view, search, priorityFilter, subjectFilter, todayKey]);

  const openCreateModal = () => {
    setEditingTask(null);
    setTitle("");
    setDescription("");
    setSubject("General");
    setPriority("medium");
    setDeadline("");
    setEstimatedMinutes(25);
    setIsRecurring(false);
    setRecurrenceRule("daily");
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setSubject(task.subject);
    setPriority(task.priority);
    setDeadline(task.deadline ? task.deadline.slice(0, 10) : "");
    setEstimatedMinutes(task.estimatedMinutes);
    setIsRecurring(task.isRecurring);
    setRecurrenceRule(task.recurrenceRule ?? "daily");
    setModalOpen(true);
  };

  const handleSubmitTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const deadlineIso = deadline ? new Date(`${deadline}T23:59:00`).toISOString() : null;
    if (editingTask) {
      updateTask(editingTask.id, {
        title: title.trim(),
        description: description.trim(),
        subject: subject.trim() || "General",
        priority,
        deadline: deadlineIso,
        estimatedMinutes: Math.max(5, estimatedMinutes),
        isRecurring,
        recurrenceRule: isRecurring ? recurrenceRule : null,
      });
    } else {
      createTask({
        title: title.trim(),
        description: description.trim(),
        subject: subject.trim() || "General",
        priority,
        deadline: deadlineIso,
        estimatedMinutes: Math.max(5, estimatedMinutes),
        isRecurring,
        recurrenceRule: isRecurring ? recurrenceRule : null,
      });
    }
    setModalOpen(false);
  };

  const startFocusOnTask = (taskId: string) => {
    setTaskId(taskId);
    start();
    router.push("/focus");
  };

  const hasActiveFilter = priorityFilter !== "all" || subjectFilter !== "all";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasks"
        subtitle="Keep track of what matters today."
        actions={
          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        }
      />

      {/* Compact Daily Study Target Strip */}
      <Surface className="px-5 py-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-text-secondary">
            Today&apos;s Goal ·{" "}
            <span className="font-semibold text-text-primary tabular-nums">
              {formatMinutesReadable(stats.todayMinutes)} /{" "}
              {formatMinutesReadable(stats.todayGoalMinutes)}
            </span>{" "}
            <span className="text-text-tertiary">({stats.todayGoalPercent}%)</span>
          </span>
          <button
            onClick={() => {
              setGoalMinutesInput(stats.todayGoalMinutes);
              setGoalModalOpen(true);
            }}
            className="text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Edit goal
          </button>
        </div>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
          <div
            className="h-full rounded-full bg-accent-solid transition-all duration-300"
            style={{ width: `${stats.todayGoalPercent}%` }}
          />
        </div>
      </Surface>

      {/* Clean View Tabs & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex max-w-full overflow-x-auto no-scrollbar rounded-full border border-border-subtle bg-surface p-1">
          {(
            [
              { id: "today", label: "Today" },
              { id: "upcoming", label: "Upcoming" },
              { id: "completed", label: "Completed" },
              { id: "all", label: "All" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setView(tab.id)}
              className={cn(
                "shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer",
                view === tab.id
                  ? "bg-elevated text-text-primary shadow-sm"
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-tertiary" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="h-9 w-full sm:w-48 rounded-full border border-border-subtle bg-surface pl-9 pr-4 text-xs text-text-primary placeholder:text-text-tertiary focus:border-border-strong focus:outline-none"
            />
          </div>

          <button
            onClick={() => setShowFilters((p) => !p)}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition cursor-pointer",
              showFilters || hasActiveFilter
                ? "border-border-strong bg-elevated text-text-primary"
                : "border-border-subtle bg-surface text-text-secondary hover:text-text-primary"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filter</span>
          </button>
        </div>
      </div>

      {/* Optional Filter Row (only shown when Filter is toggled) */}
      {showFilters || hasActiveFilter ? (
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="h-9 rounded-full border border-border-subtle bg-surface px-3.5 text-xs text-text-primary"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="h-9 rounded-full border border-border-subtle bg-surface px-3.5 text-xs text-text-primary"
          >
            <option value="all">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          {hasActiveFilter ? (
            <button
              onClick={() => {
                setPriorityFilter("all");
                setSubjectFilter("all");
              }}
              className="text-xs text-text-tertiary hover:text-text-primary px-2 cursor-pointer"
            >
              Clear
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Calm Apple Reminders-style Task List */}
      <Surface className="divide-y divide-border-subtle overflow-hidden">
        {filteredTasks.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="No tasks here"
              description="Add a study task to keep your day organized and link sessions."
              action={
                <Button size="sm" onClick={openCreateModal}>
                  <Plus className="h-3.5 w-3.5" />
                  New Task
                </Button>
              }
            />
          </div>
        ) : (
          filteredTasks.map((task) => {
            const done = task.status === "completed";
            const dotClass = PRIORITY_DOT[task.priority];
            return (
              <div
                key={task.id}
                className="flex flex-col gap-2.5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-elevated/35 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    onClick={() => toggleTaskComplete(task.id)}
                    aria-label={done ? "Mark incomplete" : "Mark complete"}
                    className="mt-0.5 text-text-tertiary hover:text-text-primary shrink-0 cursor-pointer"
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {dotClass && !done ? (
                        <span
                          className={cn("h-2 w-2 rounded-full shrink-0", dotClass)}
                          title={`${task.priority} priority`}
                        />
                      ) : null}
                      <p
                        className={cn(
                          "text-[15px] font-medium leading-snug",
                          done ? "line-through text-text-tertiary" : "text-text-primary"
                        )}
                      >
                        {task.title}
                      </p>
                    </div>

                    {task.description ? (
                      <p className="mt-0.5 text-xs text-text-secondary line-clamp-1">
                        {task.description}
                      </p>
                    ) : null}

                    <p className="mt-1 text-xs text-text-tertiary tabular-nums">
                      {task.subject} · {task.actualMinutes}/{task.estimatedMinutes}m
                      {task.deadline
                        ? ` · Due ${formatDisplayDate(task.deadline, workspace.settings.dateFormat)}`
                        : ""}
                      {task.isRecurring && task.recurrenceRule ? ` · ${task.recurrenceRule}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                  {!done ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => startFocusOnTask(task.id)}
                    >
                      <Play className="h-3 w-3" />
                      Focus
                    </Button>
                  ) : null}
                  <button
                    onClick={() => openEditModal(task)}
                    aria-label="Edit task"
                    className="rounded-full p-2 text-text-tertiary hover:bg-elevated hover:text-text-primary cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => deleteTask(task.id)}
                    aria-label="Delete task"
                    className="rounded-full p-2 text-text-tertiary hover:bg-rose-500/12 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </Surface>

      {/* Create / Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? "Edit Task" : "New Task"}
      >
        <form onSubmit={handleSubmitTask} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary">Title</label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete Chapter 4 problems"
              className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary focus:border-border-strong focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary">
              Notes (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Scope or details..."
              className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary focus:border-border-strong focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Biology"
                className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary">Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary">
                Duration (minutes)
              </label>
              <input
                type="number"
                min={5}
                max={600}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-elevated px-4 py-3">
            <label className="flex items-center gap-2 text-xs font-medium text-text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="rounded"
              />
              Repeat task
            </label>
            {isRecurring ? (
              <select
                value={recurrenceRule ?? "daily"}
                onChange={(e) => setRecurrenceRule(e.target.value as RecurrenceRule)}
                className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs text-text-primary"
              >
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            ) : null}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingTask ? "Save Changes" : "Create Task"}</Button>
          </div>
        </form>
      </Modal>

      {/* Daily Goal Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="Daily Study Goal"
        subtitle="Set your focus target for today."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const safe = Math.max(15, goalMinutesInput);
            setDailyGoalForDate(todayKey, safe);
            updateSettings({ dailyGoalMinutes: safe });
            setGoalModalOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-text-secondary">
              Target (minutes) — {(goalMinutesInput / 60).toFixed(1)} hours
            </label>
            <input
              type="number"
              min={15}
              max={720}
              step={15}
              value={goalMinutesInput}
              onChange={(e) => setGoalMinutesInput(Number(e.target.value))}
              className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {[60, 120, 180, 240, 300].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setGoalMinutesInput(m)}
                  className="rounded-full border border-border-subtle bg-elevated px-3.5 py-1.5 text-xs text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  {formatMinutesReadable(m)}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setGoalModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Goal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
