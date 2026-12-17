"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  pauseMediaKeepAlive,
  startMediaKeepAlive,
  stopMediaKeepAlive,
  syncTimerMediaSession,
} from "@/lib/audio/media-session";
import { soundEngine } from "@/lib/audio/sound-engine";
import { formatDurationSeconds } from "@/lib/format";
import { triggerHaptic } from "@/lib/haptics";
import { createDefaultTimerState, DEFAULT_SUBJECT } from "@/lib/storage/defaults";
import type {
  DistractionReason,
  FocusSession,
  PersistedTimerState,
  SessionType,
  TimerMode,
} from "@/lib/types";
import { useAppData } from "./AppDataProvider";

const TIMER_STORAGE_KEY = "focus_os_timer_v1";
const PENDING_SUMMARY_STORAGE_KEY = "focus_os_pending_summary_v1";

export interface PendingSessionSummary {
  savedSessionId?: string;
  sessionType: SessionType;
  mode: TimerMode;
  taskId: string | null;
  subject: string;
  startTime: string;
  endTime: string;
  plannedDurationSec: number;
  actualDurationSec: number;
  completionStatus: "completed" | "ended_early";
  distractionCount: number;
}

interface TimerContextValue {
  timer: PersistedTimerState;
  displaySeconds: number;
  elapsedSeconds: number;
  progressRatio: number;
  pendingSummary: PendingSessionSummary | null;
  recoveryPromptOpen: boolean;
  setRecoveryPromptOpen: (open: boolean) => void;
  setMode: (mode: TimerMode, customFocusMin?: number, customBreakMin?: number) => void;
  setCustomDurationSeconds: (totalSeconds: number) => void;
  setTaskId: (taskId: string | null) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  addMinutes: (minutes: number) => void;
  skipSession: () => void;
  endSessionEarly: () => void;
  recordDistractionInSession: (reason: DistractionReason, notes?: string) => void;
  switchToRecovery15Min: () => void;
  commitPendingSummary: (rating: number | null, notes: string) => FocusSession | null;
  closePendingSummary: () => void;
  discardPendingSummary: () => void;
}

const TimerContext = createContext<TimerContextValue | null>(null);

function getPlannedSecondsForMode(
  mode: TimerMode,
  sessionType: SessionType,
  settings: ReturnType<typeof useAppData>["workspace"]["settings"],
  customFocusMin: number,
  customBreakMin: number,
  customFocusSec?: number
): number {
  if (mode === "stopwatch") return 0;
  if (sessionType === "short_break") {
    return (mode === "custom" ? customBreakMin : settings.shortBreakMin) * 60;
  }
  if (sessionType === "long_break") {
    return settings.longBreakMin * 60;
  }
  switch (mode) {
    case "pomodoro":
      return settings.defaultPomodoroMin * 60;
    case "short_focus":
      return 15 * 60;
    case "long_focus":
      return 50 * 60;
    case "countdown":
      return 30 * 60;
    case "custom":
      return customFocusSec && customFocusSec > 0 ? customFocusSec : customFocusMin * 60;
  }
}

// External timer store backed by localStorage so SSR & hydration match 100%
const SERVER_TIMER_SNAPSHOT: PersistedTimerState = createDefaultTimerState();
let cachedRawTimer: string | null = null;
let cachedParsedTimer: PersistedTimerState = SERVER_TIMER_SNAPSHOT;
const timerListeners = new Set<() => void>();

function subscribeTimerStore(callback: () => void) {
  timerListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === TIMER_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    timerListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

let cachedRawPending: string | null = null;
let cachedParsedPending: PendingSessionSummary | null = null;
const pendingListeners = new Set<() => void>();

function subscribePendingStore(callback: () => void) {
  pendingListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === PENDING_SUMMARY_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    pendingListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getPendingSnapshot(): PendingSessionSummary | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PENDING_SUMMARY_STORAGE_KEY);
    if (raw === cachedRawPending) return cachedParsedPending;
    cachedRawPending = raw;
    cachedParsedPending = raw ? (JSON.parse(raw) as PendingSessionSummary) : null;
    return cachedParsedPending;
  } catch {
    return null;
  }
}

function getServerPendingSnapshot(): PendingSessionSummary | null {
  return null;
}

function writePendingSummary(next: PendingSessionSummary | null) {
  try {
    const serialized = next ? JSON.stringify(next) : null;
    cachedRawPending = serialized;
    cachedParsedPending = next;
    if (typeof window !== "undefined") {
      if (serialized === null) {
        window.localStorage.removeItem(PENDING_SUMMARY_STORAGE_KEY);
      } else {
        window.localStorage.setItem(PENDING_SUMMARY_STORAGE_KEY, serialized);
      }
    }
  } catch {
    // ignore storage errors
  }
  pendingListeners.forEach((l) => l());
}

function getTimerSnapshot(): PersistedTimerState {
  try {
    const raw = window.localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return SERVER_TIMER_SNAPSHOT;
    if (raw !== cachedRawTimer) {
      cachedRawTimer = raw;
      cachedParsedTimer = JSON.parse(raw) as PersistedTimerState;
    }
    return cachedParsedTimer;
  } catch {
    return SERVER_TIMER_SNAPSHOT;
  }
}

function getServerTimerSnapshot(): PersistedTimerState {
  return SERVER_TIMER_SNAPSHOT;
}

function writeTimerSnapshot(updater: (prev: PersistedTimerState) => PersistedTimerState) {
  const prev = typeof window !== "undefined" ? getTimerSnapshot() : SERVER_TIMER_SNAPSHOT;
  const next = updater(prev);
  try {
    const serialized = JSON.stringify(next);
    cachedRawTimer = serialized;
    cachedParsedTimer = next;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(TIMER_STORAGE_KEY, serialized);
    }
  } catch {
    // ignore storage errors
  }
  timerListeners.forEach((l) => l());
}

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const {
    workspace,
    recordFocusSession,
    updateFocusSession,
    deleteFocusSession,
    logDistraction,
  } = useAppData();
  const { settings, tasks } = workspace;

  const timer = useSyncExternalStore(
    subscribeTimerStore,
    getTimerSnapshot,
    getServerTimerSnapshot
  );

  const pendingSummary = useSyncExternalStore(
    subscribePendingStore,
    getPendingSnapshot,
    getServerPendingSnapshot
  );

  const [nowMs, setNowMs] = useState<number>(0);
  const [recoveryPromptOpen, setRecoveryPromptOpen] = useState(false);

  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  // Screen Wake Lock when running
  useEffect(() => {
    let released = false;
    async function manageWakeLock() {
      if (typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
      const nav = navigator as unknown as {
        wakeLock: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
      };
      if (timer.status === "running") {
        try {
          const lock = await nav.wakeLock.request("screen");
          if (released) {
            void lock.release();
          } else {
            wakeLockRef.current = lock;
          }
        } catch {
          // Wake lock denied or unsupported in background tab
        }
      } else if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // ignore
        }
        wakeLockRef.current = null;
      }
    }
    void manageWakeLock();
    return () => {
      released = true;
    };
  }, [timer.status]);

  const notifyCompletion = useCallback(
    (finishedType: SessionType) => {
      triggerHaptic([25, 80, 25, 80, 35]);
      if (settings.soundNotifications) {
        void soundEngine.playCompletionChime(3);
      }
      if (
        settings.browserNotifications &&
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        new Notification("FOCUS OS", {
          body:
            finishedType === "focus"
              ? "Focus session complete. Take a moment to review your progress."
              : "Break finished. Ready for your next focus session.",
        });
      }
    },
    [settings.soundNotifications, settings.browserNotifications]
  );

  const transitionToNextPhase = useCallback(
    (prev: PersistedTimerState, autoStart: boolean): PersistedTimerState => {
      let nextType: SessionType = "focus";
      let nextCycle = prev.completedPomodorosInCycle;

      if (prev.sessionType === "focus") {
        if (prev.mode === "pomodoro") {
          nextCycle = prev.completedPomodorosInCycle + 1;
          nextType =
            nextCycle % settings.sessionsBeforeLongBreak === 0 ? "long_break" : "short_break";
        } else {
          nextType = "short_break";
        }
      } else {
        nextType = "focus";
      }

      const planned = getPlannedSecondsForMode(
        prev.mode,
        nextType,
        settings,
        prev.customFocusMinutes,
        prev.customBreakMinutes,
        prev.customFocusSeconds
      );
      const now = Date.now();

      return {
        ...prev,
        sessionType: nextType,
        status: autoStart ? "running" : "idle",
        plannedDurationSec: planned,
        startedAtMs: autoStart ? now : null,
        accumulatedSec: 0,
        targetEndMs: autoStart && planned > 0 ? now + planned * 1000 : null,
        completedPomodorosInCycle: nextCycle,
        pauseCountThisSession: 0,
        distractionCountThisSession: 0,
        sessionStartIso: autoStart ? new Date(now).toISOString() : null,
      };
    },
    [settings]
  );

  const timerRef = useRef(timer);
  useEffect(() => {
    timerRef.current = timer;
  }, [timer]);

  const checkAndHandleCompletion = useCallback(
    (currentNow: number) => {
      const current = timerRef.current;
      if (
        current.status !== "running" ||
        current.mode === "stopwatch" ||
        current.plannedDurationSec <= 0 ||
        current.startedAtMs === null
      ) {
        return;
      }

      const currentElapsed =
        current.accumulatedSec + Math.max(0, Math.floor((currentNow - current.startedAtMs) / 1000));

      if (currentElapsed < current.plannedDurationSec) return;

      const endIso = new Date(currentNow).toISOString();
      const startIso =
        current.sessionStartIso ??
        new Date(currentNow - current.plannedDurationSec * 1000).toISOString();

      const linkedTask = tasks.find((t) => t.id === current.taskId);
      notifyCompletion(current.sessionType);

      if (current.sessionType === "focus") {
        // Persist completed focus session immediately so analytics/streaks never lose data
        const saved = recordFocusSession({
          taskId: current.taskId,
          subject: linkedTask?.subject || DEFAULT_SUBJECT,
          sessionType: "focus",
          mode: current.mode,
          startTime: startIso,
          endTime: endIso,
          plannedDurationSec: current.plannedDurationSec,
          actualDurationSec: current.plannedDurationSec,
          completionStatus: "completed",
          productivityRating: null,
          distractionCount: current.distractionCountThisSession,
          notes: "",
        });
        writePendingSummary({
          savedSessionId: saved.id,
          sessionType: "focus",
          mode: current.mode,
          taskId: current.taskId,
          subject: linkedTask?.subject || DEFAULT_SUBJECT,
          startTime: startIso,
          endTime: endIso,
          plannedDurationSec: current.plannedDurationSec,
          actualDurationSec: current.plannedDurationSec,
          completionStatus: "completed",
          distractionCount: current.distractionCountThisSession,
        });
        writeTimerSnapshot((prev) => transitionToNextPhase(prev, settings.autoStartBreaks));
      } else {
        recordFocusSession({
          taskId: current.taskId,
          subject: linkedTask?.subject || DEFAULT_SUBJECT,
          sessionType: current.sessionType,
          mode: current.mode,
          startTime: startIso,
          endTime: endIso,
          plannedDurationSec: current.plannedDurationSec,
          actualDurationSec: current.plannedDurationSec,
          completionStatus: "completed",
          productivityRating: null,
          distractionCount: 0,
          notes: "",
        });
        writeTimerSnapshot((prev) => transitionToNextPhase(prev, settings.autoStartSessions));
      }
    },
    [
      tasks,
      notifyCompletion,
      transitionToNextPhase,
      settings.autoStartBreaks,
      settings.autoStartSessions,
      recordFocusSession,
    ]
  );

  // Timestamp-accurate ticker + visibility change sync
  useEffect(() => {
    if (timer.status !== "running") return;
    const tick = () => {
      const n = Date.now();
      setNowMs(n);
      checkAndHandleCompletion(n);
    };
    const immediate = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 250);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        tick();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [timer.status, checkAndHandleCompletion]);

  const elapsedSeconds = (() => {
    if (timer.status === "running" && timer.startedAtMs !== null && nowMs > 0) {
      return timer.accumulatedSec + Math.max(0, Math.floor((nowMs - timer.startedAtMs) / 1000));
    }
    return timer.accumulatedSec;
  })();

  const displaySeconds =
    timer.mode === "stopwatch"
      ? elapsedSeconds
      : Math.max(0, timer.plannedDurationSec - elapsedSeconds);

  const progressRatio =
    timer.mode === "stopwatch" || timer.plannedDurationSec <= 0
      ? 0
      : Math.min(1, elapsedSeconds / timer.plannedDurationSec);

  const setMode = useCallback(
    (mode: TimerMode, customFocusMin?: number, customBreakMin?: number) => {
      writeTimerSnapshot((prev) => {
        const cf = customFocusMin ?? prev.customFocusMinutes;
        const cb = customBreakMin ?? prev.customBreakMinutes;
        const customSec =
          customFocusMin !== undefined ? customFocusMin * 60 : prev.customFocusSeconds;
        const planned = getPlannedSecondsForMode(mode, "focus", settings, cf, cb, customSec);
        return {
          ...prev,
          mode,
          sessionType: "focus",
          status: "idle",
          plannedDurationSec: planned,
          startedAtMs: null,
          accumulatedSec: 0,
          targetEndMs: null,
          pauseCountThisSession: 0,
          distractionCountThisSession: 0,
          sessionStartIso: null,
          customFocusMinutes: cf,
          customBreakMinutes: cb,
          customFocusSeconds: customSec,
        };
      });
    },
    [settings]
  );

  const setCustomDurationSeconds = useCallback((totalSeconds: number) => {
    const safeSec = Math.max(1, Math.min(24 * 3600 - 1, Math.round(totalSeconds)));
    writeTimerSnapshot((prev) => ({
      ...prev,
      mode: "custom",
      sessionType: "focus",
      status: "idle",
      plannedDurationSec: safeSec,
      startedAtMs: null,
      accumulatedSec: 0,
      targetEndMs: null,
      pauseCountThisSession: 0,
      distractionCountThisSession: 0,
      sessionStartIso: null,
      customFocusMinutes: Math.max(1, Math.round(safeSec / 60)),
      customFocusSeconds: safeSec,
    }));
  }, []);

  const setTaskId = useCallback((taskId: string | null) => {
    writeTimerSnapshot((prev) => ({ ...prev, taskId }));
  }, []);

  const start = useCallback(() => {
    soundEngine.unlock();
    startMediaKeepAlive();
    triggerHaptic(14);
    const now = Date.now();
    setNowMs(now);
    writeTimerSnapshot((prev) => {
      const planned =
        prev.plannedDurationSec > 0 || prev.mode === "stopwatch"
          ? prev.plannedDurationSec
          : getPlannedSecondsForMode(
            prev.mode,
            prev.sessionType,
            settings,
            prev.customFocusMinutes,
            prev.customBreakMinutes,
            prev.customFocusSeconds
          );
      return {
        ...prev,
        status: "running",
        plannedDurationSec: planned,
        startedAtMs: now,
        accumulatedSec: 0,
        targetEndMs: planned > 0 ? now + planned * 1000 : null,
        sessionStartIso: new Date(now).toISOString(),
        pauseCountThisSession: 0,
        distractionCountThisSession: 0,
      };
    });
  }, [settings]);

  const pause = useCallback(() => {
    pauseMediaKeepAlive();
    triggerHaptic(10);
    const now = Date.now();
    writeTimerSnapshot((prev) => {
      if (prev.status !== "running") return prev;
      const added = prev.startedAtMs ? Math.max(0, Math.floor((now - prev.startedAtMs) / 1000)) : 0;
      const nextPauses = prev.pauseCountThisSession + 1;
      return {
        ...prev,
        status: "paused",
        startedAtMs: null,
        accumulatedSec: prev.accumulatedSec + added,
        targetEndMs: null,
        pauseCountThisSession: nextPauses,
      };
    });
  }, []);

  const resume = useCallback(() => {
    soundEngine.unlock();
    startMediaKeepAlive();
    triggerHaptic(14);
    const now = Date.now();
    setNowMs(now);
    writeTimerSnapshot((prev) => {
      if (prev.status !== "paused") return prev;
      const remaining = Math.max(0, prev.plannedDurationSec - prev.accumulatedSec);
      return {
        ...prev,
        status: "running",
        startedAtMs: now,
        targetEndMs: prev.mode === "stopwatch" ? null : now + remaining * 1000,
      };
    });
  }, []);

  const reset = useCallback(() => {
    stopMediaKeepAlive();
    writeTimerSnapshot((prev) => {
      const planned = getPlannedSecondsForMode(
        prev.mode,
        prev.sessionType,
        settings,
        prev.customFocusMinutes,
        prev.customBreakMinutes,
        prev.customFocusSeconds
      );
      return {
        ...prev,
        status: "idle",
        plannedDurationSec: planned,
        startedAtMs: null,
        accumulatedSec: 0,
        targetEndMs: null,
        pauseCountThisSession: 0,
        distractionCountThisSession: 0,
        sessionStartIso: null,
      };
    });
  }, [settings]);

  const addMinutes = useCallback((minutes: number) => {
    const addSec = minutes * 60;
    writeTimerSnapshot((prev) => {
      if (prev.mode === "stopwatch") return prev;
      const nextPlanned = Math.max(60, prev.plannedDurationSec + addSec);
      return {
        ...prev,
        plannedDurationSec: nextPlanned,
        targetEndMs: prev.targetEndMs ? prev.targetEndMs + addSec * 1000 : null,
      };
    });
  }, []);

  const skipSession = useCallback(() => {
    writeTimerSnapshot((prev) => transitionToNextPhase(prev, false));
  }, [transitionToNextPhase]);

  const endSessionEarly = useCallback(() => {
    stopMediaKeepAlive();
    triggerHaptic([12, 40, 12]);
    const now = Date.now();
    const totalElapsed =
      timer.status === "running" && timer.startedAtMs
        ? timer.accumulatedSec + Math.max(0, Math.floor((now - timer.startedAtMs) / 1000))
        : timer.accumulatedSec;

    const linkedTask = tasks.find((t) => t.id === timer.taskId);

    if (timer.sessionType === "focus" && totalElapsed >= 60) {
      const completionStatus = timer.mode === "stopwatch" ? "completed" : "ended_early";
      const startTime =
        timer.sessionStartIso ?? new Date(now - totalElapsed * 1000).toISOString();
      const endTime = new Date(now).toISOString();
      const plannedDurationSec =
        timer.mode === "stopwatch" ? totalElapsed : timer.plannedDurationSec;
      const subject = linkedTask?.subject || DEFAULT_SUBJECT;

      let savedSessionId: string | undefined;
      if (completionStatus === "completed") {
        const saved = recordFocusSession({
          taskId: timer.taskId,
          subject,
          sessionType: "focus",
          mode: timer.mode,
          startTime,
          endTime,
          plannedDurationSec,
          actualDurationSec: totalElapsed,
          completionStatus: "completed",
          productivityRating: null,
          distractionCount: timer.distractionCountThisSession,
          notes: "",
        });
        savedSessionId = saved.id;
      }

      writePendingSummary({
        savedSessionId,
        sessionType: "focus",
        mode: timer.mode,
        taskId: timer.taskId,
        subject,
        startTime,
        endTime,
        plannedDurationSec,
        actualDurationSec: totalElapsed,
        completionStatus,
        distractionCount: timer.distractionCountThisSession,
      });
    }

    reset();
  }, [timer, tasks, recordFocusSession, reset]);

  const recordDistractionInSession = useCallback(
    (reason: DistractionReason, notes = "") => {
      logDistraction(reason, notes, null);
      writeTimerSnapshot((prev) => ({
        ...prev,
        distractionCountThisSession: prev.distractionCountThisSession + 1,
      }));
    },
    [logDistraction]
  );

  const switchToRecovery15Min = useCallback(() => {
    setRecoveryPromptOpen(false);
    const now = Date.now();
    setNowMs(now);
    writeTimerSnapshot((prev) => ({
      ...prev,
      mode: "short_focus",
      sessionType: "focus",
      status: "running",
      plannedDurationSec: 15 * 60,
      startedAtMs: now,
      accumulatedSec: 0,
      targetEndMs: now + 15 * 60 * 1000,
      pauseCountThisSession: 0,
      sessionStartIso: new Date(now).toISOString(),
    }));
  }, []);

  const commitPendingSummary = useCallback(
    (rating: number | null, notes: string) => {
      if (!pendingSummary) return null;
      if (pendingSummary.savedSessionId) {
        updateFocusSession(pendingSummary.savedSessionId, {
          productivityRating: rating,
          notes,
        });
        const existing =
          workspace.sessions.find((s) => s.id === pendingSummary.savedSessionId) ?? null;
        writePendingSummary(null);
        return existing ? { ...existing, productivityRating: rating, notes } : null;
      }
      const saved = recordFocusSession({
        taskId: pendingSummary.taskId,
        subject: pendingSummary.subject,
        sessionType: pendingSummary.sessionType,
        mode: pendingSummary.mode,
        startTime: pendingSummary.startTime,
        endTime: pendingSummary.endTime,
        plannedDurationSec: pendingSummary.plannedDurationSec,
        actualDurationSec: pendingSummary.actualDurationSec,
        completionStatus: pendingSummary.completionStatus,
        productivityRating: rating,
        distractionCount: pendingSummary.distractionCount,
        notes,
      });
      writePendingSummary(null);
      return saved;
    },
    [pendingSummary, recordFocusSession, updateFocusSession, workspace.sessions]
  );

  const closePendingSummary = useCallback(() => {
    writePendingSummary(null);
  }, []);

  const discardPendingSummary = useCallback(() => {
    if (pendingSummary?.savedSessionId) {
      deleteFocusSession(pendingSummary.savedSessionId);
    }
    writePendingSummary(null);
  }, [deleteFocusSession, pendingSummary]);

  // Sync live browser tab title + OS Lock Screen / Notification MediaSession controls
  useEffect(() => {
    if (typeof document === "undefined") return;

    const linkedTask = tasks.find((t) => t.id === timer.taskId);
    const phaseLabel =
      timer.sessionType === "focus"
        ? "Focusing"
        : timer.sessionType === "short_break"
        ? "Short Break"
        : "Long Break";
    const formatted = formatDurationSeconds(displaySeconds);

    if (timer.status === "running") {
      document.title = `${formatted} · ${phaseLabel} · FOCUS OS`;
      startMediaKeepAlive();
    } else if (timer.status === "paused") {
      document.title = `Paused · ${formatted} · FOCUS OS`;
      pauseMediaKeepAlive();
    } else {
      document.title = "FOCUS OS — Personal Productivity & Study Environment";
      stopMediaKeepAlive();
    }

    syncTimerMediaSession({
      status: timer.status,
      title: linkedTask ? `${formatted} · ${linkedTask.title}` : `${formatted} · ${phaseLabel}`,
      subtitle:
        timer.status === "paused"
          ? `Paused · FOCUS OS`
          : linkedTask
          ? `${phaseLabel} · ${linkedTask.subject}`
          : "FOCUS OS",
      durationSec: timer.mode === "stopwatch" ? 0 : timer.plannedDurationSec,
      elapsedSec: elapsedSeconds,
      onPlay: () => {
        if (timer.status === "paused") resume();
        else start();
      },
      onPause: pause,
      onStop: endSessionEarly,
    });
  }, [
    timer.status,
    timer.sessionType,
    timer.mode,
    timer.plannedDurationSec,
    timer.taskId,
    displaySeconds,
    elapsedSeconds,
    tasks,
    start,
    pause,
    resume,
    endSessionEarly,
  ]);

  return (
    <TimerContext.Provider
      value={{
        timer,
        displaySeconds,
        elapsedSeconds,
        progressRatio,
        pendingSummary,
        recoveryPromptOpen,
        setRecoveryPromptOpen,
        setMode,
        setCustomDurationSeconds,
        setTaskId,
        start,
        pause,
        resume,
        reset,
        addMinutes,
        skipSession,
        endSessionEarly,
        recordDistractionInSession,
        switchToRecovery15Min,
        commitPendingSummary,
        closePendingSummary,
        discardPendingSummary,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error("useTimer must be used inside TimerProvider");
  return ctx;
}
