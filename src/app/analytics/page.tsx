"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { BarChart3, Play } from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { Button, EmptyState, PageHeader, Surface } from "@/components/ui/primitives";
import { type AnalyticsRange, computeDashboardAndAnalytics } from "@/lib/analytics/metrics";
import { cn } from "@/lib/cn";
import { formatMinutesReadable } from "@/lib/format";

const LazyAnalyticsCharts = dynamic(
  () => import("@/components/analytics/AnalyticsCharts").then((m) => m.AnalyticsCharts),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-80 rounded-2xl bg-surface animate-pulse" />
        <div className="h-80 rounded-2xl bg-surface animate-pulse" />
      </div>
    ),
  }
);

const RANGE_OPTIONS: Array<{ id: AnalyticsRange; label: string }> = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "all", label: "All time" },
];

export default function AnalyticsPage() {
  const { workspace } = useAppData();
  const [range, setRange] = useState<AnalyticsRange>("7d");

  const stats = useMemo(
    () =>
      computeDashboardAndAnalytics(
        workspace.sessions,
        workspace.tasks,
        workspace.dailyGoals,
        workspace.settings,
        range
      ),
    [workspace.sessions, workspace.tasks, workspace.dailyGoals, workspace.settings, range]
  );

  const distractionBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of workspace.distractionLogs) {
      counts.set(d.reason, (counts.get(d.reason) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([reason, count]) => ({ reason: reason.replace("_", " "), count }))
      .sort((a, b) => b.count - a.count);
  }, [workspace.distractionLogs]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Productivity Analytics"
        subtitle="Computed exclusively from your genuine completed focus sessions and tasks."
        actions={
          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar rounded-full border border-border-subtle bg-surface p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => setRange(opt.id)}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer",
                  range === opt.id
                    ? "bg-elevated text-text-primary shadow-sm"
                    : "text-text-secondary hover:text-text-primary"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      />

      {stats.totalAllTimeSessions === 0 ? (
        <Surface className="p-8">
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" />}
            title="No completed focus sessions recorded yet"
            description="Analytics reflect only real, completed focus sessions. Complete your first session in Focus Room to unlock charts, trends, and insights."
            action={
              <Link href="/focus">
                <Button size="sm">
                  <Play className="h-3.5 w-3.5" />
                  Start First Session
                </Button>
              </Link>
            }
          />
        </Surface>
      ) : (
        <>
          {/* Core Metrics Grid */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <Surface className="p-4">
              <p className="text-[11px] text-text-tertiary">Total Focused</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums">
                {formatMinutesReadable(stats.rangeTotalMinutes)}
              </p>
            </Surface>
            <Surface className="p-4">
              <p className="text-[11px] text-text-tertiary">Today / Week / Month</p>
              <p className="mt-1.5 text-sm font-semibold tabular-nums">
                {formatMinutesReadable(stats.todayMinutes)} /{" "}
                {formatMinutesReadable(stats.weeklyMinutes)} /{" "}
                {formatMinutesReadable(stats.monthlyMinutes)}
              </p>
            </Surface>
            <Surface className="p-4">
              <p className="text-[11px] text-text-tertiary">Completed Sessions</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums">
                {stats.rangeSessionCount}
              </p>
            </Surface>
            <Surface className="p-4">
              <p className="text-[11px] text-text-tertiary">Avg Session</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums">
                {stats.averageSessionMinutes}m
              </p>
            </Surface>
            <Surface className="p-4">
              <p className="text-[11px] text-text-tertiary">Task Completion</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums">
                {stats.taskCompletionRate}%
              </p>
            </Surface>
            <Surface className="p-4">
              <p className="text-[11px] text-text-tertiary">Peak Focus Hour</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums">
                {stats.bestHour ? stats.bestHour.label : "—"}
              </p>
            </Surface>
          </div>

          {/* 4 Interactive Recharts Visualizations */}
          <LazyAnalyticsCharts
            weeklyBars={stats.weeklyBars}
            monthlyTrend={stats.monthlyTrend}
            subjectDistribution={stats.subjectDistribution}
            durationBuckets={stats.durationBuckets}
          />

          {/* 5. Daily Study Heatmap (12 weeks) & Distraction Frequency */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Surface className="p-6 lg:col-span-8">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold tracking-tight">Daily Study Heatmap</h3>
                  <p className="text-xs text-text-secondary">
                    Last 12 weeks · Consistency {stats.focusConsistency}% · Goal completion{" "}
                    {stats.todayGoalPercent}% today
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-text-tertiary">
                  <span>Less</span>
                  <span className="h-2.5 w-2.5 rounded-sm bg-elevated" />
                  <span className="h-2.5 w-2.5 rounded-sm bg-zinc-600" />
                  <span className="h-2.5 w-2.5 rounded-sm bg-zinc-400" />
                  <span className="h-2.5 w-2.5 rounded-sm bg-zinc-200" />
                  <span className="h-2.5 w-2.5 rounded-sm bg-white" />
                  <span>More</span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-12 gap-1.5">
                {stats.heatmapDays.map((day) => (
                  <div
                    key={day.dateKey}
                    title={`${day.dateKey}: ${day.minutes} minutes`}
                    className={cn(
                      "aspect-square rounded-md transition-colors",
                      day.level === 0 && "bg-elevated",
                      day.level === 1 && "bg-zinc-600/70",
                      day.level === 2 && "bg-zinc-400/80",
                      day.level === 3 && "bg-zinc-200",
                      day.level === 4 && "bg-white"
                    )}
                  />
                ))}
              </div>
            </Surface>

            <Surface className="p-6 lg:col-span-4">
              <h3 className="text-sm font-semibold tracking-tight">Distraction Insights</h3>
              <p className="text-xs text-text-secondary">
                Logged interruptions across focus sessions
              </p>
              {distractionBreakdown.length === 0 ? (
                <p className="mt-6 text-xs text-text-tertiary">
                  No distractions logged yet. Use the Distracted button during a session if your flow breaks.
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {distractionBreakdown.map((d) => (
                    <li
                      key={d.reason}
                      className="flex items-center justify-between rounded-2xl bg-elevated px-4 py-2.5 text-xs"
                    >
                      <span className="capitalize text-text-primary">{d.reason}</span>
                      <span className="font-mono font-medium tabular-nums text-text-secondary">
                        {d.count}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Surface>
          </div>
        </>
      )}
    </div>
  );
}
