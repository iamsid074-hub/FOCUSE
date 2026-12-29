import { toLocalDateKey } from "@/lib/format";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  createDefaultCourseProgress,
  createEmptyWorkspace,
  DEFAULT_SETTINGS,
  DEFAULT_SUBJECT,
} from "./defaults";
import type {
  CourseProgress,
  DailyGoal,
  DistractionLog,
  FocusSession,
  Note,
  SoundPreset,
  Task,
  UnlockedAchievement,
  UserProfile,
  UserSettings,
  WorkspaceSnapshot,
} from "@/lib/types";

const LOCAL_STORAGE_KEY_PREFIX = "focus_os_workspace_v1_";

function getLocalStorageKey(scopeId: string): string {
  return `${LOCAL_STORAGE_KEY_PREFIX}${scopeId}`;
}

function normalizeDefaultSubject(subject?: string | null): string {
  const trimmed = subject?.trim();
  if (!trimmed || trimmed === "General") return DEFAULT_SUBJECT;
  return trimmed;
}

function normalizeCourseProgress(raw?: Partial<CourseProgress> | null): CourseProgress {
  const todayKey = typeof window !== "undefined" ? toLocalDateKey() : "";
  const base = createDefaultCourseProgress(todayKey);
  if (!raw) return base;
  return {
    courseId: raw.courseId || base.courseId,
    startDate: raw.startDate || todayKey,
    completedTopics: Array.isArray(raw.completedTopics) ? raw.completedTopics : [],
    dailyActiveStage:
      raw.dailyActiveStage && typeof raw.dailyActiveStage === "object"
        ? raw.dailyActiveStage
        : {},
  };
}

export function loadLocalWorkspace(scopeId = "local", email = ""): WorkspaceSnapshot {
  if (typeof window === "undefined") {
    return createEmptyWorkspace(scopeId, email);
  }
  try {
    const raw = window.localStorage.getItem(getLocalStorageKey(scopeId));
    if (!raw) {
      return {
        ...createEmptyWorkspace(scopeId, email),
        courseProgress: normalizeCourseProgress(null),
      };
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceSnapshot>;
    const empty = createEmptyWorkspace(scopeId, email);
    return {
      ...empty,
      ...parsed,
      profile: { ...empty.profile, ...(parsed.profile ?? {}), id: scopeId },
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      tasks: Array.isArray(parsed.tasks)
        ? parsed.tasks.map((t) => ({ ...t, subject: normalizeDefaultSubject(t.subject) }))
        : [],
      sessions: Array.isArray(parsed.sessions)
        ? parsed.sessions.map((s) => ({ ...s, subject: normalizeDefaultSubject(s.subject) }))
        : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      dailyGoals: Array.isArray(parsed.dailyGoals) ? parsed.dailyGoals : [],
      soundPresets: Array.isArray(parsed.soundPresets) ? parsed.soundPresets : [],
      distractionLogs: Array.isArray(parsed.distractionLogs) ? parsed.distractionLogs : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      courseProgress: normalizeCourseProgress(parsed.courseProgress),
      isDemoData: Boolean(parsed.isDemoData),
    };
  } catch {
    return createEmptyWorkspace(scopeId, email);
  }
}

export function saveLocalWorkspace(snapshot: WorkspaceSnapshot, scopeId = "local") {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getLocalStorageKey(scopeId), JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function clearLocalWorkspace(scopeId = "local") {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(getLocalStorageKey(scopeId));
}

export function getLocalPendingSummary(scopeId = "local"): {
  tasks: number;
  sessions: number;
  notes: number;
} | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(getLocalStorageKey(scopeId));
  if (!raw) return null;
  const local = loadLocalWorkspace(scopeId);
  if (local.isDemoData) return null;
  const count =
    local.tasks.length +
    local.sessions.length +
    local.notes.length +
    local.dailyGoals.length +
    local.soundPresets.length;
  if (count === 0) return null;
  return {
    tasks: local.tasks.length,
    sessions: local.sessions.length,
    notes: local.notes.length,
  };
}

/**
 * Fetches full user workspace from Supabase PostgreSQL tables when authenticated.
 */
export async function fetchSupabaseWorkspace(
  userId: string,
  email: string
): Promise<WorkspaceSnapshot | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;

  const [
    profileRes,
    tasksRes,
    sessionsRes,
    notesRes,
    goalsRes,
    presetsRes,
    distractionsRes,
    achievementsRes,
    settingsRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.from("tasks").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase
      .from("focus_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("start_time", { ascending: false }),
    supabase.from("notes").select("*").eq("user_id", userId).order("updated_at", { ascending: false }),
    supabase.from("daily_goals").select("*").eq("user_id", userId),
    supabase
      .from("sound_presets")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("distraction_logs")
      .select("*")
      .eq("user_id", userId)
      .order("logged_at", { ascending: false }),
    supabase.from("user_achievements").select("*").eq("user_id", userId),
    supabase.from("user_settings").select("*").eq("user_id", userId).maybeSingle(),
  ]);

  const empty = createEmptyWorkspace(userId, email);

  const profile: UserProfile = profileRes.data
    ? {
        id: profileRes.data.id,
        email: profileRes.data.email ?? email,
        fullName: profileRes.data.full_name ?? "Focused Learner",
        studyField: profileRes.data.study_field ?? "",
        bio: profileRes.data.bio ?? "",
        xp: profileRes.data.xp ?? 0,
        level: profileRes.data.level ?? 1,
        createdAt: profileRes.data.created_at,
        updatedAt: profileRes.data.updated_at,
      }
    : empty.profile;

  const tasks: Task[] = (tasksRes.data ?? []).map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description ?? "",
    subject: normalizeDefaultSubject(r.subject),
    priority: r.priority,
    status: r.status,
    deadline: r.deadline,
    estimatedMinutes: r.estimated_minutes ?? 25,
    actualMinutes: r.actual_minutes ?? 0,
    isRecurring: Boolean(r.is_recurring),
    recurrenceRule: r.recurrence_rule ?? null,
    completedAt: r.completed_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));

  const sessions: FocusSession[] = (sessionsRes.data ?? []).map((r) => ({
    id: r.id,
    taskId: r.task_id,
    subject: normalizeDefaultSubject(r.subject),
    sessionType: r.session_type,
    mode: r.mode,
    startTime: r.start_time,
    endTime: r.end_time,
    plannedDurationSec: r.planned_duration_sec,
    actualDurationSec: r.actual_duration_sec,
    completionStatus: r.completion_status,
    productivityRating: r.productivity_rating,
    distractionCount: r.distraction_count ?? 0,
    notes: r.notes ?? "",
    createdAt: r.created_at,
  }));

  const notes: Note[] = (notesRes.data ?? []).map((r) => ({
    id: r.id,
    taskId: r.task_id,
    title: r.title,
    content: r.content ?? "",
    tags: Array.isArray(r.tags) ? r.tags : [],
    isPinned: Boolean(r.is_pinned),
    isQuickCapture: Boolean(r.is_quick_capture),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));

  const dailyGoals: DailyGoal[] = (goalsRes.data ?? []).map((r) => ({
    date: r.goal_date,
    targetMinutes: r.target_minutes,
  }));

  const soundPresets: SoundPreset[] = (presetsRes.data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    volumes: r.volumes ?? {},
    masterVolume: Number(r.master_volume ?? 0.7),
    createdAt: r.created_at,
  }));

  const distractionLogs: DistractionLog[] = (distractionsRes.data ?? []).map((r) => ({
    id: r.id,
    sessionId: r.session_id,
    reason: r.reason,
    notes: r.notes ?? "",
    loggedAt: r.logged_at,
  }));

  const unlockedAchievements: UnlockedAchievement[] = (achievementsRes.data ?? []).map((r) => ({
    achievementId: r.achievement_id,
    unlockedAt: r.unlocked_at,
  }));

  const sRow = settingsRes.data;
  const settings: UserSettings = sRow
    ? {
        ...DEFAULT_SETTINGS,
        theme: sRow.theme ?? "dark",
        timeFormat: sRow.time_format ?? "24h",
        dateFormat: sRow.date_format ?? "MMM d, yyyy",
        language: sRow.language ?? "en",
        defaultPomodoroMin: sRow.default_pomodoro_min ?? 25,
        shortBreakMin: sRow.short_break_min ?? 5,
        longBreakMin: sRow.long_break_min ?? 15,
        sessionsBeforeLongBreak: sRow.sessions_before_long_break ?? 4,
        autoStartBreaks: Boolean(sRow.auto_start_breaks),
        autoStartSessions: Boolean(sRow.auto_start_sessions),
        soundNotifications: sRow.sound_notifications ?? true,
        browserNotifications: Boolean(sRow.browser_notifications),
        deepFocusHideUi: sRow.deep_focus_hide_ui ?? true,
        dailyGoalMinutes: sRow.daily_goal_minutes ?? 120,
        weeklyGoalMinutes: sRow.weekly_goal_minutes ?? 840,
        streakWeekendPause: Boolean(sRow.streak_weekend_pause),
        defaultEnvironment: sRow.default_environment ?? "minimal-black",
        distractionDomains: Array.isArray(sRow.distraction_domains) ? sRow.distraction_domains : [],
        focusRemindersEnabled: sRow.focus_reminders_enabled ?? true,
      }
    : { ...DEFAULT_SETTINGS };

  const existingLocal = loadLocalWorkspace(userId, email);

  return {
    profile,
    tasks,
    sessions,
    notes,
    dailyGoals,
    soundPresets,
    distractionLogs,
    unlockedAchievements,
    courseProgress: existingLocal.courseProgress,
    settings,
    isDemoData: false,
  };
}
