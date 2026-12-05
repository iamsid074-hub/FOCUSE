"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Play,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { useTimer } from "@/components/providers/TimerProvider";
import { Badge, Button, EmptyState, Surface } from "@/components/ui/primitives";
import { computeDashboardAndAnalytics } from "@/lib/analytics/metrics";
import {
  formatDurationSeconds,
  formatLongDate,
  formatMinutesReadable,
  getGreeting,
  toLocalDateKey,
} from "@/lib/format";

export default function HomePage() {
  const router = useRouter();
  const { workspace, hydrated, toggleTaskComplete, loadDemoData } = useAppData();
  const { timer, setTaskId, start } = useTimer();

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

  const todayKey = toLocalDateKey();

  const todayTasks = useMemo(() => {
    return workspace.tasks
      .filter((t) => {
        if (t.status === "completed") return false;
        if (!t.deadline) return true;
        return toLocalDateKey(t.deadline) <= todayKey;
      })
      .slice(0, 6);
  }, [workspace.tasks, todayKey]);

  const upcomingTasks = useMemo(() => {
    return workspace.tasks
      .filter((t) => t.status !== "completed" && t.deadline && toLocalDateKey(t.deadline) > todayKey)
      .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""))
      .slice(0, 5);
  }, [workspace.tasks, todayKey]);

  const recentSessions = useMemo(() => {
    return workspace.sessions.slice(0, 5);
  }, [workspace.sessions]);

  const handleQuickStart = (taskId?: string) => {
    if (taskId) {
      setTaskId(taskId);
    }
    if (timer.status === "idle") {
      start();
    }
    router.push("/focus");
  };

  const maxWeeklyBar = Math.max(60, ...stats.weeklyBars.map((b) => b.minutes));

  if (!hydrated) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-[32px] bg-surface" />
        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
          <div className="h-28 rounded-[28px] bg-surface" />
          <div className="h-28 rounded-[28px] bg-surface" />
          <div className="h-28 rounded-[28px] bg-surface" />
          <div className="h-28 rounded-[28px] bg-surface" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Personalized Greeting & Primary CTA */}
      <section className="apple-surface flex flex-col gap-5 rounded-[32px] border border-border-subtle bg-surface p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-text-tertiary">
            {formatLongDate()}
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-text-primary md:text-3xl">
            {getGreeting()}, {workspace.profile.fullName.split(" ")[0] || "Learner"}
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            {stats.todayMinutes > 0
              ? `You have focused for ${formatMinutesReadable(stats.todayMinutes)} today (${stats.todayGoalPercent}% of your ${formatMinutesReadable(stats.todayGoalMinutes)} daily goal).`
              : `Your daily goal is ${formatMinutesReadable(stats.todayGoalMinutes)}. Pick a task and begin a calm session.`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
          <Button size="lg" className="w-full sm:w-auto" onClick={() => handleQuickStart()}>
            <Play className="h-4 w-4 fill-current" />
            {timer.status === "running" ? "Return" : "Start Focusing"}
          </Button>
          <Link href="/tasks" className="w-full sm:w-auto">
            <Button size="lg" variant="secondary" className="w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              New Task
            </Button>
          </Link>
        </div>
      </section>

      {/* Key Daily & Streak Metrics (4 clean metrics) */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Surface className="p-5">
          <div className="flex items-center justify-between text-text-tertiary">
            <span className="text-xs font-medium">Today&apos;s Focus</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
            {formatMinutesReadable(stats.todayMinutes)}
          </p>
          <div className="mt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
              <div
                className="h-full rounded-full bg-accent-solid transition-all duration-300"
                style={{ width: `${stats.todayGoalPercent}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-text-secondary tabular-nums">
              {stats.todayGoalPercent}% of {formatMinutesReadable(stats.todayGoalMinutes)} goal
            </p>
          </div>
        </Surface>

        <Surface className="p-5">
          <div className="flex items-center justify-between text-text-tertiary">
            <span className="text-xs font-medium">Current Streak</span>
            <Flame className="h-4 w-4" />
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
            {stats.streaks.currentStreak}{" "}
            <span className="text-sm font-normal text-text-secondary">
              {stats.streaks.currentStreak === 1 ? "day" : "days"}
            </span>
          </p>
          <p className="mt-3 text-[11px] text-text-secondary tabular-nums">
            Longest: {stats.streaks.longestStreak} days · Weekly: {stats.streaks.weeklyStreak}w
          </p>
        </Surface>

        <Surface className="p-5">
          <div className="flex items-center justify-between text-text-tertiary">
            <span className="text-xs font-medium">Completed Sessions</span>
            <Target className="h-4 w-4" />
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
            {stats.totalAllTimeSessions}
          </p>
          <p className="mt-3 text-[11px] text-text-secondary tabular-nums">
            Total focus: {formatMinutesReadable(stats.totalAllTimeMinutes)}
          </p>
        </Surface>

        <Surface className="p-5">
          <div className="flex items-center justify-between text-text-tertiary">
            <span className="text-xs font-medium">This Week</span>
            <Sparkles className="h-4 w-4" />
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
            {formatMinutesReadable(stats.weeklyMinutes)}
          </p>
          <p className="mt-3 text-[11px] text-text-secondary tabular-nums">
            Avg session: {stats.averageSessionMinutes}m · Consistency {stats.focusConsistency}%
          </p>
        </Surface>
      </section>

      {/* Main Split: Today's Tasks & Weekly Overview */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Today's & Upcoming Tasks */}
        <Surface className="p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold tracking-tight">Today&apos;s Tasks</h2>
              <p className="text-xs text-text-secondary">
                Select any task to start a linked focus session.
              </p>
            </div>
            <Link
              href="/tasks"
              className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary hover:text-text-primary"
            >
              All tasks <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5">
            {todayTasks.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-5 w-5" />}
                title="No pending tasks for today"
                description="Add a study task to track estimated vs. actual focus time, or jump straight into Focus Room."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Link href="/tasks">
                      <Button size="sm">Create Task</Button>
                    </Link>
                    {workspace.sessions.length === 0 && workspace.tasks.length === 0 ? (
                      <Button size="sm" variant="secondary" onClick={loadDemoData}>
                        Load Demo Workspace
                      </Button>
                    ) : null}
                  </div>
                }
              />
            ) : (
              <ul className="divide-y divide-border-subtle">
                {todayTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        onClick={() => toggleTaskComplete(task.id)}
                        aria-label={`Mark ${task.title} complete`}
                        className="text-text-tertiary hover:text-text-primary shrink-0 cursor-pointer"
                      >
                        <Circle className="h-4 w-4" />
                      </button>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text-primary">
                          {task.title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-text-tertiary">
                          <span>{task.subject}</span>
                          <span>·</span>
                          <span className="tabular-nums">
                            {task.actualMinutes}/{task.estimatedMinutes}m
                          </span>
                          {task.priority === "urgent" || task.priority === "high" ? (
                            <Badge tone={task.priority === "urgent" ? "danger" : "warning"}>
                              {task.priority}
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleQuickStart(task.id)}
                      className="shrink-0"
                    >
                      <Play className="h-3 w-3" />
                      Focus
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {upcomingTasks.length > 0 ? (
            <div className="mt-6 border-t border-border-subtle pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                Upcoming Deadlines
              </p>
              <ul className="mt-3 space-y-2">
                {upcomingTasks.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between text-xs text-text-secondary"
                  >
                    <span className="truncate font-medium text-text-primary">{t.title}</span>
                    <span className="shrink-0 tabular-nums text-text-tertiary">
                      {t.deadline ? new Date(t.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Surface>

        {/* Weekly Productivity Overview & Recent Activity */}
        <div className="space-y-6 lg:col-span-5">
          <Surface className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold tracking-tight">Weekly Overview</h2>
                <p className="text-xs text-text-secondary">
                  Last 7 days · {formatMinutesReadable(stats.weeklyMinutes)} total
                </p>
              </div>
              <Link
                href="/analytics"
                className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary hover:text-text-primary"
              >
                Insights <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-7 gap-2 items-end h-36">
              {stats.weeklyBars.map((bar) => {
                const heightPct =
                  bar.minutes > 0 ? Math.max(8, Math.round((bar.minutes / maxWeeklyBar) * 100)) : 4;
                const isToday = bar.dateKey === todayKey;
                return (
                  <div key={bar.dateKey} className="flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[10px] tabular-nums text-text-tertiary">
                      {bar.minutes > 0 ? `${bar.minutes}m` : ""}
                    </span>
                    <div className="w-full max-w-[26px] flex-1 flex items-end rounded-full bg-elevated/60 overflow-hidden">
                      <div
                        className={`w-full rounded-full transition-all duration-300 ${
                          bar.minutes === 0
                            ? "bg-border-subtle"
                            : isToday
                            ? "bg-accent-solid"
                            : "bg-text-secondary/70"
                        }`}
                        style={{ height: `${heightPct}%` }}
                        title={`${bar.label}: ${bar.minutes}m`}
                      />
                    </div>
                    <span
                      className={`text-[11px] ${
                        isToday ? "font-semibold text-text-primary" : "text-text-tertiary"
                      }`}
                    >
                      {bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </Surface>

          <Surface className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold tracking-tight">Recent Activity</h2>
              <Link
                href="/calendar"
                className="text-xs font-medium text-text-secondary hover:text-text-primary"
              >
                Calendar
              </Link>
            </div>
            {recentSessions.length === 0 ? (
              <p className="mt-4 text-xs text-text-secondary">
                Completed focus sessions will appear here with duration, subject, and rating.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {recentSessions.map((s) => {
                  const task = workspace.tasks.find((t) => t.id === s.taskId);
                  return (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-elevated/60 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-text-primary">
                          {task ? task.title : s.subject}
                        </p>
                        <p className="mt-0.5 text-[11px] text-text-tertiary">
                          {new Date(s.startTime).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}{" "}
                          · {s.mode.replace("_", " ")}
                          {s.completionStatus !== "completed" ? ` (${s.completionStatus.replace("_", " ")})` : ""}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-text-primary">
                        {formatDurationSeconds(s.actualDurationSec)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Surface>
        </div>
      </section>
    </div>
  );
}
