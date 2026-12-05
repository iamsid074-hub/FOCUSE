"use client";

import React, { useMemo } from "react";
import { Award, CheckCircle2, Flame, Lock, Trophy } from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { Badge, PageHeader, Surface } from "@/components/ui/primitives";
import {
  ACHIEVEMENTS_CATALOG,
  computeDashboardAndAnalytics,
  computeLevelFromXp,
  evaluateAchievements,
} from "@/lib/analytics/metrics";
import { cn } from "@/lib/cn";
import { formatDisplayDate, formatMinutesReadable } from "@/lib/format";

export default function AchievementsPage() {
  const { workspace } = useAppData();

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

  const levelInfo = useMemo(
    () => computeLevelFromXp(workspace.profile.xp),
    [workspace.profile.xp]
  );

  const { progressMap } = useMemo(
    () =>
      evaluateAchievements(
        workspace.sessions,
        workspace.unlockedAchievements,
        workspace.settings.streakWeekendPause
      ),
    [workspace.sessions, workspace.unlockedAchievements, workspace.settings.streakWeekendPause]
  );

  const weeklyActiveDays = stats.weeklyBars.filter((b) => b.minutes > 0).length;
  const weeklyChallenges = [
    {
      title: "Weekly Focus Target",
      description: `Accumulate ${formatMinutesReadable(workspace.settings.weeklyGoalMinutes)} of genuine focus this week.`,
      current: stats.weeklyMinutes,
      target: workspace.settings.weeklyGoalMinutes,
      unit: "min",
    },
    {
      title: "5-Day Consistency",
      description: "Complete at least one focus session on 5 separate days over the last 7 days.",
      current: weeklyActiveDays,
      target: 5,
      unit: "days",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Achievements & Momentum"
        subtitle="XP and milestones are earned exclusively from genuine completed focus sessions."
      />

      {/* Level & Streaks Header */}
      <div className="grid gap-4 md:grid-cols-3">
        <Surface className="p-5 md:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-tertiary">Current Level</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
                Level {levelInfo.level}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-text-secondary tabular-nums">
                Total XP: <span className="font-semibold text-text-primary">{workspace.profile.xp}</span>
              </p>
              <p className="text-[11px] text-text-tertiary tabular-nums">
                {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to next level
              </p>
            </div>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-elevated">
            <div
              className="h-full rounded-full bg-accent-solid transition-all duration-300"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
        </Surface>

        <Surface className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-text-tertiary">
            <span className="text-xs font-medium">Active Streaks</span>
            <Flame className="h-4 w-4" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <p className="text-xl font-semibold tabular-nums">{stats.streaks.currentStreak}d</p>
              <p className="text-[11px] text-text-secondary">Daily Streak</p>
            </div>
            <div>
              <p className="text-xl font-semibold tabular-nums">{stats.streaks.weeklyStreak}w</p>
              <p className="text-[11px] text-text-secondary">Weekly Streak</p>
            </div>
          </div>
        </Surface>
      </div>

      {/* Personal Records */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <Surface className="p-4 sm:p-5">
          <p className="text-[11px] text-text-tertiary">Longest Streak</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {stats.personalRecords.longestStreak} days
          </p>
        </Surface>
        <Surface className="p-4 sm:p-5">
          <p className="text-[11px] text-text-tertiary">Best Study Day</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {formatMinutesReadable(stats.personalRecords.bestDayMinutes)}
          </p>
        </Surface>
        <Surface className="p-4 sm:p-5">
          <p className="text-[11px] text-text-tertiary">Longest Session</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {formatMinutesReadable(stats.personalRecords.longestSessionMinutes)}
          </p>
        </Surface>
      </div>

      {/* Weekly Challenges */}
      <Surface className="p-6">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-text-secondary" />
          <h2 className="text-sm font-semibold tracking-tight">Weekly Challenges</h2>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {weeklyChallenges.map((c) => {
            const pct = Math.min(100, Math.round((c.current / Math.max(1, c.target)) * 100));
            const done = c.current >= c.target;
            return (
              <div key={c.title} className="rounded-2xl bg-elevated/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-text-primary">{c.title}</p>
                  <Badge tone={done ? "success" : "neutral"}>
                    {done ? "Completed" : `${pct}%`}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-text-secondary">{c.description}</p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full bg-accent-solid"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-text-tertiary tabular-nums">
                  {Math.min(c.current, c.target)} / {c.target} {c.unit}
                </p>
              </div>
            );
          })}
        </div>
      </Surface>

      {/* Achievement Badges */}
      <div>
        <h2 className="mb-3 text-sm font-semibold tracking-tight">Milestone Badges</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS_CATALOG.map((def) => {
            const prog = progressMap[def.id];
            const pct = Math.min(
              100,
              Math.round(((prog?.current ?? 0) / def.targetValue) * 100)
            );
            return (
              <Surface
                key={def.id}
                className={cn(
                  "p-5 transition-colors",
                  prog?.unlocked ? "border-border-strong" : "opacity-80"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-elevated text-text-primary">
                    {prog?.unlocked ? (
                      <Award className="h-4.5 w-4.5 text-amber-400" />
                    ) : (
                      <Lock className="h-4 w-4 text-text-tertiary" />
                    )}
                  </div>
                  <Badge tone={prog?.unlocked ? "success" : "neutral"}>
                    +{def.xpReward} XP
                  </Badge>
                </div>

                <h3 className="mt-4 text-sm font-semibold text-text-primary">{def.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                  {def.description}
                </p>

                <div className="mt-4">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                    <div
                      className="h-full rounded-full bg-accent-solid"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-text-tertiary tabular-nums">
                    <span>
                      {prog?.current ?? 0} / {def.targetValue} {def.metricLabel}
                    </span>
                    {prog?.unlocked && prog.unlockedAt ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        {formatDisplayDate(prog.unlockedAt, workspace.settings.dateFormat)}
                      </span>
                    ) : null}
                  </div>
                </div>
              </Surface>
            );
          })}
        </div>
      </div>
    </div>
  );
}
