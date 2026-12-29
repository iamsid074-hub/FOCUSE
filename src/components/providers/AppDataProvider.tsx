"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  calculateSessionXp,
  computeLevelFromXp,
  evaluateAchievements,
  isGenuineCompletedFocusSession,
} from "@/lib/analytics/metrics";
import { COURSE_TOPIC_BY_ID } from "@/lib/course/pen200";
import { toLocalDateKey } from "@/lib/format";
import { createEmptyWorkspace, DEFAULT_SETTINGS, DEFAULT_SUBJECT } from "@/lib/storage/defaults";
import { buildDemoWorkspace } from "@/lib/storage/demo-seed";
import {
  clearLocalWorkspace,
  fetchSupabaseWorkspace,
  getLocalPendingSummary,
  loadLocalWorkspace,
  saveLocalWorkspace,
} from "@/lib/storage/repository";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  DistractionLog,
  DistractionReason,
  FocusSession,
  Note,
  RecurrenceRule,
  SoundPreset,
  Task,
  TaskPriority,
  TaskStatus,
  UserProfile,
  UserSettings,
  WorkspaceSnapshot,
} from "@/lib/types";
import { useTheme } from "./ThemeProvider";

interface AppDataContextValue {
  workspace: WorkspaceSnapshot;
  hydrated: boolean;
  user: User | null;
  authLoading: boolean;
  supabaseConfigured: boolean;
  newlyUnlockedBadgeIds: string[];
  dismissUnlockedBadges: () => void;
  // Auth
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error?: string; message?: string }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ error?: string; message?: string }>;
  // Tasks
  createTask: (input: {
    title: string;
    description?: string;
    subject?: string;
    priority?: TaskPriority;
    deadline?: string | null;
    estimatedMinutes?: number;
    isRecurring?: boolean;
    recurrenceRule?: RecurrenceRule;
  }) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskComplete: (id: string) => void;
  // Sessions
  recordFocusSession: (
    session: Omit<FocusSession, "id" | "createdAt">
  ) => FocusSession;
  updateFocusSession: (
    id: string,
    patch: Partial<Pick<FocusSession, "productivityRating" | "notes">>
  ) => void;
  deleteFocusSession: (id: string) => void;
  // Notes
  createNote: (input: {
    title: string;
    content: string;
    tags?: string[];
    taskId?: string | null;
    isPinned?: boolean;
    isQuickCapture?: boolean;
  }) => Note;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  // Goals, Presets, Distractions, Settings, Profile
  setDailyGoalForDate: (date: string, targetMinutes: number) => void;
  saveSoundPreset: (preset: Omit<SoundPreset, "id" | "createdAt">) => void;
  deleteSoundPreset: (id: string) => void;
  logDistraction: (reason: DistractionReason, notes?: string, sessionId?: string | null) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  updateProfile: (patch: Partial<Pick<UserProfile, "fullName" | "studyField" | "bio">>) => void;
  // Course Progress (Select-Only)
  toggleCourseTopicOnDate: (topicId: string, dateKey?: string) => void;
  setCourseDayStage: (dateKey: string, stageId: string | null) => void;
  setCourseStartDate: (startDate: string) => void;
  // Workspace Management
  // Workspace Management & Local-to-Cloud Merge
  pendingLocalImport: { tasks: number; sessions: number; notes: number } | null;
  importLocalToCloud: () => Promise<void>;
  dismissLocalImport: () => void;
  exportPersonalData: () => void;
  loadDemoData: () => void;
  clearWorkspaceData: () => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

function computeNextDeadline(currentDeadline: string | null, rule: RecurrenceRule): string | null {
  const base = currentDeadline ? new Date(currentDeadline) : new Date();
  if (Number.isNaN(base.getTime())) return null;
  const next = new Date(base);
  if (rule === "daily") {
    next.setDate(next.getDate() + 1);
  } else if (rule === "weekdays") {
    do {
      next.setDate(next.getDate() + 1);
    } while (next.getDay() === 0 || next.getDay() === 6);
  } else if (rule === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (rule === "monthly") {
    next.setMonth(next.getMonth() + 1);
  }
  return next.toISOString();
}

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme();
  const supabaseConfigured = isSupabaseConfigured();

  const [workspace, setWorkspace] = useState<WorkspaceSnapshot>(() => createEmptyWorkspace("local"));
  const workspaceRef = useRef(workspace);
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [newlyUnlockedBadgeIds, setNewlyUnlockedBadgeIds] = useState<string[]>([]);
  const [pendingLocalImport, setPendingLocalImport] = useState<{
    tasks: number;
    sessions: number;
    notes: number;
  } | null>(null);

  const checkPendingLocalImport = useCallback((userId: string) => {
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem(`focus_os_merged_${userId}`) === "done") {
      setPendingLocalImport(null);
      return;
    }
    setPendingLocalImport(getLocalPendingSummary("local"));
  }, []);

  const scopeId = user?.id ?? "local";

  useEffect(() => {
    workspaceRef.current = workspace;
  }, [workspace]);

  // Initial load & Supabase Auth listener
  useEffect(() => {
    let active = true;

    async function init() {
      if (!supabaseConfigured) {
        const local = loadLocalWorkspace("local");
        if (!active) return;
        setWorkspace(local);
        setTheme(local.settings.theme);
        setAuthLoading(false);
        setHydrated(true);
        return;
      }

      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        const local = loadLocalWorkspace("local");
        if (!active) return;
        setWorkspace(local);
        setAuthLoading(false);
        setHydrated(true);
        return;
      }

      const {
        data: { user: initialUser },
      } = await supabase.auth.getUser();

      if (!active) return;
      setUser(initialUser ?? null);

      if (initialUser) {
        const remote = await fetchSupabaseWorkspace(initialUser.id, initialUser.email ?? "");
        if (!active) return;
        const resolved = remote ?? loadLocalWorkspace(initialUser.id, initialUser.email ?? "");
        setWorkspace(resolved);
        saveLocalWorkspace(resolved, initialUser.id);
        setTheme(resolved.settings.theme);
        checkPendingLocalImport(initialUser.id);
      } else {
        const local = loadLocalWorkspace("local");
        setWorkspace(local);
        setTheme(local.settings.theme);
        setPendingLocalImport(null);
      }

      setAuthLoading(false);
      setHydrated(true);
    }

    void init();

    const supabase = createSupabaseBrowserClient();
    const subscription = supabase?.auth.onAuthStateChange(async (_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        const remote = await fetchSupabaseWorkspace(nextUser.id, nextUser.email ?? "");
        if (remote) {
          setWorkspace(remote);
          saveLocalWorkspace(remote, nextUser.id);
          setTheme(remote.settings.theme);
        }
        checkPendingLocalImport(nextUser.id);
      } else {
        const local = loadLocalWorkspace("local");
        setWorkspace(local);
        setTheme(local.settings.theme);
        setPendingLocalImport(null);
      }
    });

    return () => {
      active = false;
      subscription?.data.subscription.unsubscribe();
    };
  }, [supabaseConfigured, setTheme, checkPendingLocalImport]);

  // Persist workspace changes locally
  useEffect(() => {
    if (!hydrated) return;
    saveLocalWorkspace(workspace, scopeId);
  }, [workspace, hydrated, scopeId]);

  const signIn = useCallback(async (email: string, password: string) => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return { error: "Supabase is not configured in environment variables." };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? { error: error.message } : {};
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return { error: "Supabase is not configured in environment variables." };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) return { error: error.message };
    if (!data.session) {
      return { message: "Check your email inbox to confirm your account before signing in." };
    }
    return {};
  }, []);

  const signOut = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    const local = loadLocalWorkspace("local");
    setWorkspace(local);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return { error: "Supabase is not configured in environment variables." };
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth`,
    });
    if (error) return { error: error.message };
    return { message: "Password reset link sent if an account exists for that email." };
  }, []);

  const createTask: AppDataContextValue["createTask"] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const newTask: Task = {
        id: crypto.randomUUID(),
        title: input.title.trim(),
        description: input.description?.trim() ?? "",
        subject: input.subject?.trim() || DEFAULT_SUBJECT,
        priority: input.priority ?? "medium",
        status: "todo",
        deadline: input.deadline ?? null,
        estimatedMinutes: Math.max(5, input.estimatedMinutes ?? 25),
        actualMinutes: 0,
        isRecurring: Boolean(input.isRecurring),
        recurrenceRule: input.isRecurring ? input.recurrenceRule ?? "daily" : null,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      setWorkspace((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));

      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase?.from("tasks").insert({
          id: newTask.id,
          user_id: user.id,
          title: newTask.title,
          description: newTask.description,
          subject: newTask.subject,
          priority: newTask.priority,
          status: newTask.status,
          deadline: newTask.deadline,
          estimated_minutes: newTask.estimatedMinutes,
          actual_minutes: newTask.actualMinutes,
          is_recurring: newTask.isRecurring,
          recurrence_rule: newTask.recurrenceRule,
          created_at: now,
          updated_at: now,
        });
      }

      return newTask;
    },
    [user]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      const now = new Date().toISOString();
      setWorkspace((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: now } : t)),
      }));

      if (user) {
        const supabase = createSupabaseBrowserClient();
        const dbPatch: Record<string, unknown> = { updated_at: now };
        if (patch.title !== undefined) dbPatch.title = patch.title;
        if (patch.description !== undefined) dbPatch.description = patch.description;
        if (patch.subject !== undefined) dbPatch.subject = patch.subject;
        if (patch.priority !== undefined) dbPatch.priority = patch.priority;
        if (patch.status !== undefined) dbPatch.status = patch.status;
        if (patch.deadline !== undefined) dbPatch.deadline = patch.deadline;
        if (patch.estimatedMinutes !== undefined) dbPatch.estimated_minutes = patch.estimatedMinutes;
        if (patch.actualMinutes !== undefined) dbPatch.actual_minutes = patch.actualMinutes;
        if (patch.isRecurring !== undefined) dbPatch.is_recurring = patch.isRecurring;
        if (patch.recurrenceRule !== undefined) dbPatch.recurrence_rule = patch.recurrenceRule;
        if (patch.completedAt !== undefined) dbPatch.completed_at = patch.completedAt;
        void supabase?.from("tasks").update(dbPatch).eq("id", id).eq("user_id", user.id);
      }
    },
    [user]
  );

  const deleteTask = useCallback(
    (id: string) => {
      setWorkspace((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase?.from("tasks").delete().eq("id", id).eq("user_id", user.id);
      }
    },
    [user]
  );

  const toggleTaskComplete = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      let spawnedRecurringTask: Task | null = null;
      let targetStatus: TaskStatus = "completed";
      let targetCompletedAt: string | null = now;

      setWorkspace((prev) => {
        const existing = prev.tasks.find((t) => t.id === id);
        if (!existing) return prev;
        const completing = existing.status !== "completed";
        targetStatus = completing ? "completed" : "todo";
        targetCompletedAt = completing ? now : null;

        const updatedTasks = prev.tasks.map((t) =>
          t.id === id
            ? { ...t, status: targetStatus, completedAt: targetCompletedAt, updatedAt: now }
            : t
        );

        if (completing && existing.isRecurring && existing.recurrenceRule) {
          spawnedRecurringTask = {
            ...existing,
            id: crypto.randomUUID(),
            status: "todo",
            actualMinutes: 0,
            completedAt: null,
            deadline: computeNextDeadline(existing.deadline, existing.recurrenceRule),
            createdAt: now,
            updatedAt: now,
          };
          updatedTasks.unshift(spawnedRecurringTask);
        }

        return { ...prev, tasks: updatedTasks };
      });

      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase
          ?.from("tasks")
          .update({ status: targetStatus, completed_at: targetCompletedAt, updated_at: now })
          .eq("id", id)
          .eq("user_id", user.id);

        if (spawnedRecurringTask) {
          const r: Task = spawnedRecurringTask;
          void supabase?.from("tasks").insert({
            id: r.id,
            user_id: user.id,
            title: r.title,
            description: r.description,
            subject: r.subject,
            priority: r.priority,
            status: r.status,
            deadline: r.deadline,
            estimated_minutes: r.estimatedMinutes,
            actual_minutes: 0,
            is_recurring: r.isRecurring,
            recurrence_rule: r.recurrenceRule,
            created_at: now,
            updated_at: now,
          });
        }
      }
    },
    [user]
  );

  const recordFocusSession: AppDataContextValue["recordFocusSession"] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const newSession: FocusSession = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: now,
      };

      const prev = workspaceRef.current;
      const isGenuineFocus = isGenuineCompletedFocusSession(newSession);

      const earnedXp = isGenuineFocus
        ? calculateSessionXp(newSession.actualDurationSec, newSession.distractionCount)
        : 0;

      const nextSessions = [newSession, ...prev.sessions];
      const addedMins = isGenuineFocus ? Math.round(newSession.actualDurationSec / 60) : 0;

      let updatedTaskForSync: Task | null = null;
      const nextTasks =
        newSession.taskId && addedMins > 0
          ? prev.tasks.map((t) => {
            if (t.id !== newSession.taskId) return t;
            updatedTaskForSync = {
              ...t,
              actualMinutes: t.actualMinutes + addedMins,
              status: t.status === "todo" ? ("in_progress" as const) : t.status,
              updatedAt: now,
            };
            return updatedTaskForSync;
          })
          : prev.tasks;

      const { newlyUnlocked } = evaluateAchievements(
        nextSessions,
        prev.unlockedAchievements,
        prev.settings.streakWeekendPause
      );

      const badgeXp = newlyUnlocked.length * 50;
      const nextXp = prev.profile.xp + earnedXp + badgeXp;
      const nextLevel = computeLevelFromXp(nextXp).level;

      const nextSnapshot: WorkspaceSnapshot = {
        ...prev,
        sessions: nextSessions,
        tasks: nextTasks,
        unlockedAchievements: [...prev.unlockedAchievements, ...newlyUnlocked],
        profile: {
          ...prev.profile,
          xp: nextXp,
          level: nextLevel,
          updatedAt: now,
        },
      };

      workspaceRef.current = nextSnapshot;
      setWorkspace(nextSnapshot);

      if (newlyUnlocked.length > 0) {
        setNewlyUnlockedBadgeIds((badgeIds) => [
          ...badgeIds,
          ...newlyUnlocked.map((u) => u.achievementId),
        ]);
      }

      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase?.from("focus_sessions").insert({
          id: newSession.id,
          user_id: user.id,
          task_id: newSession.taskId,
          subject: newSession.subject,
          session_type: newSession.sessionType,
          mode: newSession.mode,
          start_time: newSession.startTime,
          end_time: newSession.endTime,
          planned_duration_sec: newSession.plannedDurationSec,
          actual_duration_sec: newSession.actualDurationSec,
          completion_status: newSession.completionStatus,
          productivity_rating: newSession.productivityRating,
          distraction_count: newSession.distractionCount,
          notes: newSession.notes,
        });

        if (updatedTaskForSync) {
          const syncedTask: Task = updatedTaskForSync;
          void supabase
            ?.from("tasks")
            .update({
              actual_minutes: syncedTask.actualMinutes,
              status: syncedTask.status,
              updated_at: now,
            })
            .eq("id", syncedTask.id)
            .eq("user_id", user.id);
        }

        if (isGenuineFocus || badgeXp > 0) {
          void supabase
            ?.from("profiles")
            .update({ xp: nextXp, level: nextLevel, updated_at: now })
            .eq("id", user.id);
        }

        if (newlyUnlocked.length > 0) {
          void supabase?.from("user_achievements").insert(
            newlyUnlocked.map((u) => ({
              user_id: user.id,
              achievement_id: u.achievementId,
              unlocked_at: u.unlockedAt,
            }))
          );
        }
      }

      return newSession;
    },
    [user]
  );

  const updateFocusSession: AppDataContextValue["updateFocusSession"] = useCallback(
    (id, patch) => {
      setWorkspace((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));

      if (user) {
        const supabase = createSupabaseBrowserClient();
        const dbPatch: Record<string, unknown> = {};
        if (patch.productivityRating !== undefined)
          dbPatch.productivity_rating = patch.productivityRating;
        if (patch.notes !== undefined) dbPatch.notes = patch.notes;
        if (Object.keys(dbPatch).length > 0) {
          void supabase?.from("focus_sessions").update(dbPatch).eq("id", id).eq("user_id", user.id);
        }
      }
    },
    [user]
  );

  const deleteFocusSession: AppDataContextValue["deleteFocusSession"] = useCallback(
    (id) => {
      const now = new Date().toISOString();
      const prev = workspaceRef.current;
      const target = prev.sessions.find((s) => s.id === id);
      if (!target) return;

      const wasGenuineFocus =
        target.sessionType === "focus" &&
        target.completionStatus === "completed" &&
        target.actualDurationSec >= 60;

      const lostXp = wasGenuineFocus
        ? calculateSessionXp(target.actualDurationSec, target.distractionCount)
        : 0;
      const lostMins = wasGenuineFocus ? Math.round(target.actualDurationSec / 60) : 0;

      let revertedTask: Task | null = null;
      const nextTasks =
        target.taskId && lostMins > 0
          ? prev.tasks.map((t) => {
            if (t.id !== target.taskId) return t;
            revertedTask = {
              ...t,
              actualMinutes: Math.max(0, t.actualMinutes - lostMins),
              updatedAt: now,
            };
            return revertedTask;
          })
          : prev.tasks;

      const nextXp = Math.max(0, prev.profile.xp - lostXp);
      const nextLevel = computeLevelFromXp(nextXp).level;

      const nextSnapshot: WorkspaceSnapshot = {
        ...prev,
        sessions: prev.sessions.filter((s) => s.id !== id),
        tasks: nextTasks,
        profile: {
          ...prev.profile,
          xp: nextXp,
          level: nextLevel,
          updatedAt: now,
        },
      };

      workspaceRef.current = nextSnapshot;
      setWorkspace(nextSnapshot);

      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase?.from("focus_sessions").delete().eq("id", id).eq("user_id", user.id);
        if (revertedTask) {
          const syncedTask: Task = revertedTask;
          void supabase
            ?.from("tasks")
            .update({ actual_minutes: syncedTask.actualMinutes, updated_at: now })
            .eq("id", syncedTask.id)
            .eq("user_id", user.id);
        }
        if (lostXp > 0) {
          void supabase
            ?.from("profiles")
            .update({ xp: nextXp, level: nextLevel, updated_at: now })
            .eq("id", user.id);
        }
      }
    },
    [user]
  );

  const createNote: AppDataContextValue["createNote"] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const newNote: Note = {
        id: crypto.randomUUID(),
        taskId: input.taskId ?? null,
        title: input.title.trim() || "Untitled Note",
        content: input.content,
        tags: input.tags ?? [],
        isPinned: Boolean(input.isPinned),
        isQuickCapture: Boolean(input.isQuickCapture),
        createdAt: now,
        updatedAt: now,
      };

      setWorkspace((prev) => ({
        ...prev,
        notes: [newNote, ...prev.notes],
      }));

      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase?.from("notes").insert({
          id: newNote.id,
          user_id: user.id,
          task_id: newNote.taskId,
          title: newNote.title,
          content: newNote.content,
          tags: newNote.tags,
          is_pinned: newNote.isPinned,
          is_quick_capture: newNote.isQuickCapture,
          created_at: now,
          updated_at: now,
        });
      }

      return newNote;
    },
    [user]
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<Note>) => {
      const now = new Date().toISOString();
      setWorkspace((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n)),
      }));

      if (user) {
        const supabase = createSupabaseBrowserClient();
        const dbPatch: Record<string, unknown> = { updated_at: now };
        if (patch.title !== undefined) dbPatch.title = patch.title;
        if (patch.content !== undefined) dbPatch.content = patch.content;
        if (patch.tags !== undefined) dbPatch.tags = patch.tags;
        if (patch.taskId !== undefined) dbPatch.task_id = patch.taskId;
        if (patch.isPinned !== undefined) dbPatch.is_pinned = patch.isPinned;
        void supabase?.from("notes").update(dbPatch).eq("id", id).eq("user_id", user.id);
      }
    },
    [user]
  );

  const deleteNote = useCallback(
    (id: string) => {
      setWorkspace((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== id),
      }));
      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase?.from("notes").delete().eq("id", id).eq("user_id", user.id);
      }
    },
    [user]
  );

  const setDailyGoalForDate = useCallback(
    (date: string, targetMinutes: number) => {
      const safe = Math.max(10, Math.round(targetMinutes));
      setWorkspace((prev) => {
        const exists = prev.dailyGoals.some((g) => g.date === date);
        const dailyGoals = exists
          ? prev.dailyGoals.map((g) => (g.date === date ? { ...g, targetMinutes: safe } : g))
          : [...prev.dailyGoals, { date, targetMinutes: safe }];
        return { ...prev, dailyGoals };
      });

      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase?.from("daily_goals").upsert(
          { user_id: user.id, goal_date: date, target_minutes: safe },
          { onConflict: "user_id,goal_date" }
        );
      }
    },
    [user]
  );

  const saveSoundPreset = useCallback(
    (preset: Omit<SoundPreset, "id" | "createdAt">) => {
      const now = new Date().toISOString();
      const created: SoundPreset = {
        ...preset,
        id: crypto.randomUUID(),
        createdAt: now,
      };
      setWorkspace((prev) => ({
        ...prev,
        soundPresets: [created, ...prev.soundPresets],
      }));
      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase?.from("sound_presets").insert({
          id: created.id,
          user_id: user.id,
          name: created.name,
          volumes: created.volumes,
          master_volume: created.masterVolume,
          created_at: now,
        });
      }
    },
    [user]
  );

  const deleteSoundPreset = useCallback(
    (id: string) => {
      setWorkspace((prev) => ({
        ...prev,
        soundPresets: prev.soundPresets.filter((p) => p.id !== id),
      }));
      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase?.from("sound_presets").delete().eq("id", id).eq("user_id", user.id);
      }
    },
    [user]
  );

  const logDistraction = useCallback(
    (reason: DistractionReason, notes = "", sessionId: string | null = null) => {
      const now = new Date().toISOString();
      const log: DistractionLog = {
        id: crypto.randomUUID(),
        sessionId,
        reason,
        notes,
        loggedAt: now,
      };
      setWorkspace((prev) => ({
        ...prev,
        distractionLogs: [log, ...prev.distractionLogs],
      }));
      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase?.from("distraction_logs").insert({
          id: log.id,
          user_id: user.id,
          session_id: log.sessionId,
          reason: log.reason,
          notes: log.notes,
          logged_at: now,
        });
      }
    },
    [user]
  );

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      if (patch.theme) {
        setTheme(patch.theme);
      }
      setWorkspace((prev) => ({
        ...prev,
        settings: { ...DEFAULT_SETTINGS, ...prev.settings, ...patch },
      }));

      if (user) {
        const supabase = createSupabaseBrowserClient();
        const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if (patch.theme !== undefined) dbPatch.theme = patch.theme;
        if (patch.timeFormat !== undefined) dbPatch.time_format = patch.timeFormat;
        if (patch.dateFormat !== undefined) dbPatch.date_format = patch.dateFormat;
        if (patch.language !== undefined) dbPatch.language = patch.language;
        if (patch.defaultPomodoroMin !== undefined)
          dbPatch.default_pomodoro_min = patch.defaultPomodoroMin;
        if (patch.shortBreakMin !== undefined) dbPatch.short_break_min = patch.shortBreakMin;
        if (patch.longBreakMin !== undefined) dbPatch.long_break_min = patch.longBreakMin;
        if (patch.sessionsBeforeLongBreak !== undefined)
          dbPatch.sessions_before_long_break = patch.sessionsBeforeLongBreak;
        if (patch.autoStartBreaks !== undefined) dbPatch.auto_start_breaks = patch.autoStartBreaks;
        if (patch.autoStartSessions !== undefined)
          dbPatch.auto_start_sessions = patch.autoStartSessions;
        if (patch.soundNotifications !== undefined)
          dbPatch.sound_notifications = patch.soundNotifications;
        if (patch.browserNotifications !== undefined)
          dbPatch.browser_notifications = patch.browserNotifications;
        if (patch.deepFocusHideUi !== undefined) dbPatch.deep_focus_hide_ui = patch.deepFocusHideUi;
        if (patch.dailyGoalMinutes !== undefined) dbPatch.daily_goal_minutes = patch.dailyGoalMinutes;
        if (patch.weeklyGoalMinutes !== undefined)
          dbPatch.weekly_goal_minutes = patch.weeklyGoalMinutes;
        if (patch.streakWeekendPause !== undefined)
          dbPatch.streak_weekend_pause = patch.streakWeekendPause;
        if (patch.defaultEnvironment !== undefined)
          dbPatch.default_environment = patch.defaultEnvironment;
        if (patch.distractionDomains !== undefined)
          dbPatch.distraction_domains = patch.distractionDomains;
        if (patch.focusRemindersEnabled !== undefined)
          dbPatch.focus_reminders_enabled = patch.focusRemindersEnabled;
        void supabase?.from("user_settings").upsert({ user_id: user.id, ...dbPatch });
      }
    },
    [setTheme, user]
  );

  const updateProfile = useCallback(
    (patch: Partial<Pick<UserProfile, "fullName" | "studyField" | "bio">>) => {
      const now = new Date().toISOString();
      setWorkspace((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch, updatedAt: now },
      }));

      if (user) {
        const supabase = createSupabaseBrowserClient();
        void supabase
          ?.from("profiles")
          .update({
            ...(patch.fullName !== undefined ? { full_name: patch.fullName } : {}),
            ...(patch.studyField !== undefined ? { study_field: patch.studyField } : {}),
            ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
            updated_at: now,
          })
          .eq("id", user.id);
      }
    },
    [user]
  );

  const dismissLocalImport = useCallback(() => {
    if (user && typeof window !== "undefined") {
      window.localStorage.setItem(`focus_os_merged_${user.id}`, "done");
    }
    setPendingLocalImport(null);
  }, [user]);

  const importLocalToCloud = useCallback(async () => {
    if (!user) return;
    const local = loadLocalWorkspace("local");
    const current = workspaceRef.current;
    const now = new Date().toISOString();

    const mergeById = <T extends { id: string }>(existing: T[], incoming: T[]) => {
      const seen = new Set(existing.map((x) => x.id));
      const added = incoming.filter((x) => !seen.has(x.id));
      return { merged: [...existing, ...added], added };
    };

    const tasksMerge = mergeById(current.tasks, local.tasks);
    const sessionsMerge = mergeById(current.sessions, local.sessions);
    const notesMerge = mergeById(current.notes, local.notes);
    const presetsMerge = mergeById(current.soundPresets, local.soundPresets);
    const distractionsMerge = mergeById(current.distractionLogs, local.distractionLogs);

    const existingGoalDates = new Set(current.dailyGoals.map((g) => g.date));
    const addedGoals = local.dailyGoals.filter((g) => !existingGoalDates.has(g.date));
    const mergedGoals = [...current.dailyGoals, ...addedGoals];

    const { newlyUnlocked } = evaluateAchievements(
      sessionsMerge.merged,
      current.unlockedAchievements,
      current.settings.streakWeekendPause
    );

    const addedGenuineXp = sessionsMerge.added.reduce((acc, s) => {
      if (s.sessionType === "focus" && s.completionStatus === "completed" && s.actualDurationSec >= 60) {
        return acc + calculateSessionXp(s.actualDurationSec, s.distractionCount);
      }
      return acc;
    }, 0);
    const nextXp = current.profile.xp + addedGenuineXp + newlyUnlocked.length * 50;
    const nextLevel = computeLevelFromXp(nextXp).level;

    const mergedSnapshot: WorkspaceSnapshot = {
      ...current,
      tasks: tasksMerge.merged,
      sessions: sessionsMerge.merged,
      notes: notesMerge.merged,
      dailyGoals: mergedGoals,
      soundPresets: presetsMerge.merged,
      distractionLogs: distractionsMerge.merged,
      unlockedAchievements: [...current.unlockedAchievements, ...newlyUnlocked],
      profile: {
        ...current.profile,
        xp: nextXp,
        level: nextLevel,
        updatedAt: now,
      },
    };

    workspaceRef.current = mergedSnapshot;
    setWorkspace(mergedSnapshot);
    saveLocalWorkspace(mergedSnapshot, user.id);

    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await Promise.all([
        tasksMerge.added.length > 0
          ? supabase.from("tasks").upsert(
            tasksMerge.added.map((t) => ({
              id: t.id,
              user_id: user.id,
              title: t.title,
              description: t.description,
              subject: t.subject,
              priority: t.priority,
              status: t.status,
              deadline: t.deadline,
              estimated_minutes: t.estimatedMinutes,
              actual_minutes: t.actualMinutes,
              is_recurring: t.isRecurring,
              recurrence_rule: t.recurrenceRule,
              completed_at: t.completedAt,
              created_at: t.createdAt,
              updated_at: t.updatedAt,
            })),
            { onConflict: "id" }
          )
          : Promise.resolve(),
        sessionsMerge.added.length > 0
          ? supabase.from("focus_sessions").upsert(
            sessionsMerge.added.map((s) => ({
              id: s.id,
              user_id: user.id,
              task_id: s.taskId,
              subject: s.subject,
              session_type: s.sessionType,
              mode: s.mode,
              start_time: s.startTime,
              end_time: s.endTime,
              planned_duration_sec: s.plannedDurationSec,
              actual_duration_sec: s.actualDurationSec,
              completion_status: s.completionStatus,
              productivity_rating: s.productivityRating,
              distraction_count: s.distractionCount,
              notes: s.notes,
            })),
            { onConflict: "id" }
          )
          : Promise.resolve(),
        notesMerge.added.length > 0
          ? supabase.from("notes").upsert(
            notesMerge.added.map((n) => ({
              id: n.id,
              user_id: user.id,
              task_id: n.taskId,
              title: n.title,
              content: n.content,
              tags: n.tags,
              is_pinned: n.isPinned,
              is_quick_capture: n.isQuickCapture,
              created_at: n.createdAt,
              updated_at: n.updatedAt,
            })),
            { onConflict: "id" }
          )
          : Promise.resolve(),
        addedGoals.length > 0
          ? supabase.from("daily_goals").upsert(
            addedGoals.map((g) => ({
              user_id: user.id,
              goal_date: g.date,
              target_minutes: g.targetMinutes,
            })),
            { onConflict: "user_id,goal_date" }
          )
          : Promise.resolve(),
        presetsMerge.added.length > 0
          ? supabase.from("sound_presets").upsert(
            presetsMerge.added.map((p) => ({
              id: p.id,
              user_id: user.id,
              name: p.name,
              volumes: p.volumes,
              master_volume: p.masterVolume,
              created_at: p.createdAt,
            })),
            { onConflict: "id" }
          )
          : Promise.resolve(),
        distractionsMerge.added.length > 0
          ? supabase.from("distraction_logs").upsert(
            distractionsMerge.added.map((d) => ({
              id: d.id,
              user_id: user.id,
              session_id: d.sessionId,
              reason: d.reason,
              notes: d.notes,
              logged_at: d.loggedAt,
            })),
            { onConflict: "id" }
          )
          : Promise.resolve(),
        newlyUnlocked.length > 0
          ? supabase.from("user_achievements").upsert(
            newlyUnlocked.map((u) => ({
              user_id: user.id,
              achievement_id: u.achievementId,
              unlocked_at: u.unlockedAt,
            })),
            { onConflict: "user_id,achievement_id" }
          )
          : Promise.resolve(),
        supabase
          .from("profiles")
          .update({ xp: nextXp, level: nextLevel, updated_at: now })
          .eq("id", user.id),
      ]);
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem(`focus_os_merged_${user.id}`, "done");
    }
    setPendingLocalImport(null);
  }, [user]);

  const toggleCourseTopicOnDate = useCallback((topicId: string, dateKey?: string) => {
    const targetDate = dateKey || toLocalDateKey();
    const topicMeta = COURSE_TOPIC_BY_ID.get(topicId);
    const nowIso = new Date().toISOString();

    setWorkspace((prev) => {
      const current = prev.courseProgress;
      const startDate = current.startDate || toLocalDateKey();
      const existsOnDate = current.completedTopics.some(
        (item) => item.topicId === topicId && item.completedDate === targetDate
      );

      let nextTopics = current.completedTopics;
      const nextStages = { ...current.dailyActiveStage };

      if (existsOnDate) {
        nextTopics = current.completedTopics.filter(
          (item) => !(item.topicId === topicId && item.completedDate === targetDate)
        );
      } else {
        nextTopics = [
          ...current.completedTopics.filter((item) => item.topicId !== topicId),
          { topicId, completedDate: targetDate, completedAt: nowIso },
        ];
        if (topicMeta && !nextStages[targetDate]) {
          nextStages[targetDate] = topicMeta.stageId;
        }
      }

      return {
        ...prev,
        courseProgress: {
          ...current,
          startDate,
          completedTopics: nextTopics,
          dailyActiveStage: nextStages,
        },
      };
    });
  }, []);

  const setCourseDayStage = useCallback((dateKey: string, stageId: string | null) => {
    setWorkspace((prev) => {
      const current = prev.courseProgress;
      const nextStages = { ...current.dailyActiveStage };
      if (!stageId) {
        delete nextStages[dateKey];
      } else {
        nextStages[dateKey] = stageId;
      }
      return {
        ...prev,
        courseProgress: {
          ...current,
          startDate: current.startDate || toLocalDateKey(),
          dailyActiveStage: nextStages,
        },
      };
    });
  }, []);

  const setCourseStartDate = useCallback((startDate: string) => {
    if (!startDate) return;
    setWorkspace((prev) => ({
      ...prev,
      courseProgress: {
        ...prev.courseProgress,
        startDate,
      },
    }));
  }, []);

  const exportPersonalData = useCallback(() => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `focus-os-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [workspace]);

  const loadDemoData = useCallback(() => {
    const demo = buildDemoWorkspace(scopeId, user?.email ?? "");
    setWorkspace(demo);
    setTheme(demo.settings.theme);
  }, [scopeId, user?.email, setTheme]);

  const clearWorkspaceData = useCallback(async () => {
    clearLocalWorkspace(scopeId);
    if (user) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await Promise.all([
          supabase.from("tasks").delete().eq("user_id", user.id),
          supabase.from("focus_sessions").delete().eq("user_id", user.id),
          supabase.from("notes").delete().eq("user_id", user.id),
          supabase.from("daily_goals").delete().eq("user_id", user.id),
          supabase.from("sound_presets").delete().eq("user_id", user.id),
          supabase.from("distraction_logs").delete().eq("user_id", user.id),
          supabase.from("user_achievements").delete().eq("user_id", user.id),
        ]);
      }
    }
    const empty = createEmptyWorkspace(scopeId, user?.email ?? "");
    setWorkspace(empty);
  }, [scopeId, user]);

  return (
    <AppDataContext.Provider
      value={{
        workspace,
        hydrated,
        user,
        authLoading,
        supabaseConfigured,
        newlyUnlockedBadgeIds,
        dismissUnlockedBadges: () => setNewlyUnlockedBadgeIds([]),
        signIn,
        signUp,
        signOut,
        sendPasswordReset,
        createTask,
        updateTask,
        deleteTask,
        toggleTaskComplete,
        recordFocusSession,
        updateFocusSession,
        deleteFocusSession,
        createNote,
        updateNote,
        deleteNote,
        setDailyGoalForDate,
        saveSoundPreset,
        deleteSoundPreset,
        logDistraction,
        updateSettings,
        updateProfile,
        toggleCourseTopicOnDate,
        setCourseDayStage,
        setCourseStartDate,
        pendingLocalImport,
        importLocalToCloud,
        dismissLocalImport,
        exportPersonalData,
        loadDemoData,
        clearWorkspaceData,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData must be used inside AppDataProvider");
  return ctx;
}
