import { toLocalDateKey } from "@/lib/format";
import type {
  AchievementDefinition,
  DailyGoal,
  FocusSession,
  Task,
  UnlockedAchievement,
  UserSettings,
} from "@/lib/types";

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    id: "first_session",
    title: "First Focus Session",
    description: "Complete your first genuine focus session.",
    category: "milestone",
    xpReward: 50,
    targetValue: 1,
    metricLabel: "sessions",
  },
  {
    id: "one_hour_total",
    title: "One Hour Focused",
    description: "Accumulate 60 minutes of completed focus time.",
    category: "volume",
    xpReward: 75,
    targetValue: 60,
    metricLabel: "minutes",
  },
  {
    id: "five_hour_day",
    title: "Five Hour Study Day",
    description: "Complete 5 hours of focused study in a single day.",
    category: "intensity",
    xpReward: 200,
    targetValue: 300,
    metricLabel: "min/day",
  },
  {
    id: "seven_day_streak",
    title: "Seven Day Streak",
    description: "Maintain a daily focus streak for 7 consecutive days.",
    category: "consistency",
    xpReward: 250,
    targetValue: 7,
    metricLabel: "days",
  },
  {
    id: "fifty_sessions",
    title: "50 Completed Sessions",
    description: "Finish 50 dedicated focus sessions.",
    category: "milestone",
    xpReward: 300,
    targetValue: 50,
    metricLabel: "sessions",
  },
  {
    id: "hundred_hours",
    title: "100 Hours Focused",
    description: "Reach 100 cumulative hours of completed deep work.",
    category: "volume",
    xpReward: 1000,
    targetValue: 6000,
    metricLabel: "minutes",
  },
];

export type AnalyticsRange = "7d" | "30d" | "90d" | "all";

export function isGenuineCompletedFocusSession(session: FocusSession): boolean {
  return (
    session.sessionType === "focus" &&
    session.completionStatus === "completed" &&
    session.actualDurationSec >= 60
  );
}

export function getRangeStartDate(range: AnalyticsRange, now = new Date()): Date | null {
  if (range === "all") return null;
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const days = range === "7d" ? 6 : range === "30d" ? 29 : 89;
  d.setDate(d.getDate() - days);
  return d;
}

export function filterSessionsByRange(
  sessions: FocusSession[],
  range: AnalyticsRange,
  now = new Date()
): FocusSession[] {
  const completed = sessions.filter(isGenuineCompletedFocusSession);
  const start = getRangeStartDate(range, now);
  if (!start) return completed;
  return completed.filter((s) => new Date(s.startTime) >= start);
}

export function getDailyTargetForDate(
  dateKey: string,
  dailyGoals: DailyGoal[],
  settings: UserSettings
): number {
  const custom = dailyGoals.find((g) => g.date === dateKey);
  return custom?.targetMinutes ?? settings.dailyGoalMinutes;
}

export function computeMinutesByDate(sessions: FocusSession[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of sessions) {
    if (!isGenuineCompletedFocusSession(s)) continue;
    const key = toLocalDateKey(s.startTime);
    map.set(key, (map.get(key) ?? 0) + s.actualDurationSec / 60);
  }
  return map;
}

export function computeStreaks(
  sessions: FocusSession[],
  weekendPause = false,
  now = new Date()
): {
  currentStreak: number;
  longestStreak: number;
  weeklyStreak: number;
} {
  const minutesByDate = computeMinutesByDate(sessions);
  const activeDates = new Set<string>();
  for (const [key, mins] of minutesByDate.entries()) {
    if (mins >= 1) activeDates.add(key);
  }

  // Current daily streak walking backwards from today (or yesterday if today not yet studied)
  let currentStreak = 0;
  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);
  const todayKey = toLocalDateKey(cursor);
  if (!activeDates.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < 3650; i++) {
    const key = toLocalDateKey(cursor);
    const dayOfWeek = cursor.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    if (activeDates.has(key)) {
      currentStreak++;
    } else if (weekendPause && isWeekend) {
      // Allowed pause without breaking streak
    } else {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }

  // Longest streak across all active dates
  const sortedKeys = Array.from(activeDates).sort();
  let longestStreak = 0;
  let running = 0;
  let prevDate: Date | null = null;

  for (const key of sortedKeys) {
    const [y, m, d] = key.split("-").map(Number);
    const curr = new Date(y, m - 1, d);
    if (!prevDate) {
      running = 1;
    } else {
      const diffDays = Math.round((curr.getTime() - prevDate.getTime()) / 86400000);
      if (diffDays === 1) {
        running++;
      } else if (weekendPause && diffDays <= 3) {
        // Check if skipped days were only Sat/Sun
        let onlyWeekends = true;
        for (let step = 1; step < diffDays; step++) {
          const check = new Date(prevDate);
          check.setDate(check.getDate() + step);
          const dow = check.getDay();
          if (dow !== 0 && dow !== 6) onlyWeekends = false;
        }
        running = onlyWeekends ? running + 1 : 1;
      } else {
        running = 1;
      }
    }
    if (running > longestStreak) longestStreak = running;
    prevDate = curr;
  }

  // Weekly streak: consecutive ISO-ish weeks (Mon-Sun) with >= 1 completed focus session
  const weekKey = (d: Date) => {
    const copy = new Date(d);
    copy.setHours(0, 0, 0, 0);
    const day = (copy.getDay() + 6) % 7; // Mon=0
    copy.setDate(copy.getDate() - day);
    return toLocalDateKey(copy);
  };

  const activeWeeks = new Set<string>();
  for (const key of activeDates) {
    const [y, m, d] = key.split("-").map(Number);
    activeWeeks.add(weekKey(new Date(y, m - 1, d)));
  }

  let weeklyStreak = 0;
  const wCursor = new Date(now);
  wCursor.setHours(0, 0, 0, 0);
  if (!activeWeeks.has(weekKey(wCursor))) {
    wCursor.setDate(wCursor.getDate() - 7);
  }
  for (let i = 0; i < 520; i++) {
    if (activeWeeks.has(weekKey(wCursor))) {
      weeklyStreak++;
      wCursor.setDate(wCursor.getDate() - 7);
    } else {
      break;
    }
  }

  return { currentStreak, longestStreak, weeklyStreak };
}

export function computeLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  // Smooth progressive curve: each level N requires N * 250 XP
  let level = 1;
  let remaining = Math.max(0, Math.floor(xp));
  while (remaining >= level * 250) {
    remaining -= level * 250;
    level++;
  }
  const nextLevelXp = level * 250;
  const progressPercent = Math.min(100, Math.round((remaining / nextLevelXp) * 100));
  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp,
    progressPercent,
  };
}

export function calculateSessionXp(actualDurationSec: number, distractionCount: number): number {
  const minutes = Math.floor(actualDurationSec / 60);
  if (minutes < 1) return 0;
  const base = minutes * 5;
  const focusBonus = distractionCount === 0 && minutes >= 20 ? 20 : 0;
  return base + focusBonus;
}

export function evaluateAchievements(
  sessions: FocusSession[],
  unlocked: UnlockedAchievement[],
  weekendPause = false
): {
  newlyUnlocked: UnlockedAchievement[];
  progressMap: Record<string, { current: number; target: number; unlocked: boolean; unlockedAt?: string }>;
} {
  const completed = sessions.filter(isGenuineCompletedFocusSession);
  const totalSessions = completed.length;
  const totalMinutes = Math.round(completed.reduce((acc, s) => acc + s.actualDurationSec / 60, 0));

  const minutesByDate = computeMinutesByDate(completed);
  let maxDayMinutes = 0;
  for (const mins of minutesByDate.values()) {
    if (mins > maxDayMinutes) maxDayMinutes = Math.round(mins);
  }

  const { longestStreak } = computeStreaks(completed, weekendPause);

  const unlockedMap = new Map(unlocked.map((u) => [u.achievementId, u.unlockedAt]));
  const newlyUnlocked: UnlockedAchievement[] = [];
  const progressMap: Record<
    string,
    { current: number; target: number; unlocked: boolean; unlockedAt?: string }
  > = {};

  const nowIso = new Date().toISOString();

  for (const def of ACHIEVEMENTS_CATALOG) {
    let current = 0;
    if (def.id === "first_session" || def.id === "fifty_sessions") {
      current = totalSessions;
    } else if (def.id === "one_hour_total" || def.id === "hundred_hours") {
      current = totalMinutes;
    } else if (def.id === "five_hour_day") {
      current = maxDayMinutes;
    } else if (def.id === "seven_day_streak") {
      current = longestStreak;
    }

    const alreadyUnlockedAt = unlockedMap.get(def.id);
    const achieved = current >= def.targetValue;

    if (achieved && !alreadyUnlockedAt) {
      newlyUnlocked.push({ achievementId: def.id, unlockedAt: nowIso });
    }

    progressMap[def.id] = {
      current: Math.min(current, def.targetValue),
      target: def.targetValue,
      unlocked: Boolean(alreadyUnlockedAt) || achieved,
      unlockedAt: alreadyUnlockedAt ?? (achieved ? nowIso : undefined),
    };
  }

  return { newlyUnlocked, progressMap };
}

export function computeDashboardAndAnalytics(
  sessions: FocusSession[],
  tasks: Task[],
  dailyGoals: DailyGoal[],
  settings: UserSettings,
  range: AnalyticsRange = "7d",
  now = new Date()
) {
  const allCompleted = sessions.filter(isGenuineCompletedFocusSession);
  const rangeCompleted = filterSessionsByRange(sessions, range, now);
  const minutesByDate = computeMinutesByDate(allCompleted);

  const todayKey = toLocalDateKey(now);
  const todayMinutes = Math.round(minutesByDate.get(todayKey) ?? 0);
  const todayGoalMinutes = getDailyTargetForDate(todayKey, dailyGoals, settings);
  const todayGoalPercent =
    todayGoalMinutes > 0 ? Math.min(100, Math.round((todayMinutes / todayGoalMinutes) * 100)) : 0;

  // Last 7 days minutes
  const weeklyBars: Array<{ dateKey: string; label: string; minutes: number; target: number }> = [];
  let weeklyMinutes = 0;
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d);
    const mins = Math.round(minutesByDate.get(key) ?? 0);
    weeklyMinutes += mins;
    weeklyBars.push({
      dateKey: key,
      label: d.toLocaleDateString("en-US", { weekday: "short" }),
      minutes: mins,
      target: getDailyTargetForDate(key, dailyGoals, settings),
    });
  }

  // Monthly (30 days)
  const monthlyTrend: Array<{ dateKey: string; label: string; minutes: number }> = [];
  let monthlyMinutes = 0;
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d);
    const mins = Math.round(minutesByDate.get(key) ?? 0);
    monthlyMinutes += mins;
    monthlyTrend.push({
      dateKey: key,
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      minutes: mins,
    });
  }

  // Range aggregate stats
  const rangeTotalMinutes = Math.round(
    rangeCompleted.reduce((sum, s) => sum + s.actualDurationSec / 60, 0)
  );
  const rangeSessionCount = rangeCompleted.length;
  const averageSessionMinutes =
    rangeSessionCount > 0 ? Math.round(rangeTotalMinutes / rangeSessionCount) : 0;

  // Subject distribution
  const subjectMap = new Map<string, number>();
  for (const s of rangeCompleted) {
    const subject = s.subject?.trim() || "General";
    subjectMap.set(subject, (subjectMap.get(subject) ?? 0) + s.actualDurationSec / 60);
  }
  const subjectDistribution = Array.from(subjectMap.entries())
    .map(([subject, mins]) => ({ subject, minutes: Math.round(mins) }))
    .sort((a, b) => b.minutes - a.minutes);

  // Best productivity hours (0-23)
  const hourBuckets = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, "0")}:00`,
    minutes: 0,
  }));
  for (const s of rangeCompleted) {
    const hour = new Date(s.startTime).getHours();
    hourBuckets[hour].minutes += Math.round(s.actualDurationSec / 60);
  }
  const bestHour = hourBuckets.reduce(
    (best, curr) => (curr.minutes > best.minutes ? curr : best),
    hourBuckets[0]
  );

  // Session duration distribution
  const durationBuckets = [
    { label: "< 15m", count: 0 },
    { label: "15-25m", count: 0 },
    { label: "26-45m", count: 0 },
    { label: "46-60m", count: 0 },
    { label: "60m+", count: 0 },
  ];
  for (const s of rangeCompleted) {
    const mins = s.actualDurationSec / 60;
    if (mins < 15) durationBuckets[0].count++;
    else if (mins <= 25) durationBuckets[1].count++;
    else if (mins <= 45) durationBuckets[2].count++;
    else if (mins <= 60) durationBuckets[3].count++;
    else durationBuckets[4].count++;
  }

  // Heatmap (last 12 weeks = 84 days)
  const heatmapDays: Array<{ dateKey: string; minutes: number; level: 0 | 1 | 2 | 3 | 4 }> = [];
  for (let i = 83; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d);
    const mins = Math.round(minutesByDate.get(key) ?? 0);
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (mins > 0 && mins < 30) level = 1;
    else if (mins >= 30 && mins < 60) level = 2;
    else if (mins >= 60 && mins < 120) level = 3;
    else if (mins >= 120) level = 4;
    heatmapDays.push({ dateKey: key, minutes: mins, level });
  }

  // Consistency in range
  const rangeDays = range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : Math.max(1, minutesByDate.size);
  const activeDaysInRange = new Set(rangeCompleted.map((s) => toLocalDateKey(s.startTime))).size;
  const focusConsistency = Math.min(100, Math.round((activeDaysInRange / rangeDays) * 100));

  // Task completion rate
  const completedTasksCount = tasks.filter((t) => t.status === "completed").length;
  const taskCompletionRate =
    tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;

  const streaks = computeStreaks(allCompleted, settings.streakWeekendPause, now);
  const totalAllTimeMinutes = Math.round(
    allCompleted.reduce((sum, s) => sum + s.actualDurationSec / 60, 0)
  );
  const maxDayMinutes = Math.max(0, ...Array.from(minutesByDate.values()).map((v) => Math.round(v)));
  const maxSessionMinutes = Math.max(
    0,
    ...allCompleted.map((s) => Math.round(s.actualDurationSec / 60))
  );

  return {
    todayMinutes,
    todayGoalMinutes,
    todayGoalPercent,
    weeklyMinutes,
    monthlyMinutes,
    rangeTotalMinutes,
    rangeSessionCount,
    totalAllTimeSessions: allCompleted.length,
    totalAllTimeMinutes,
    averageSessionMinutes,
    taskCompletionRate,
    completedTasksCount,
    focusConsistency,
    bestHour: bestHour.minutes > 0 ? bestHour : null,
    weeklyBars,
    monthlyTrend,
    subjectDistribution,
    durationBuckets,
    heatmapDays,
    streaks,
    personalRecords: {
      longestStreak: streaks.longestStreak,
      bestDayMinutes: maxDayMinutes,
      longestSessionMinutes: maxSessionMinutes,
    },
  };
}
