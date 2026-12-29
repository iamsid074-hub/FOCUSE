import type {
  CourseProgress,
  PersistedTimerState,
  UserProfile,
  UserSettings,
  WorkspaceSnapshot,
} from "@/lib/types";

export const DEFAULT_SUBJECT = "Cyber Security";

export const DEFAULT_SETTINGS: UserSettings = {
  theme: "dark",
  timeFormat: "24h",
  dateFormat: "MMM d, yyyy",
  language: "en",
  defaultPomodoroMin: 25,
  shortBreakMin: 5,
  longBreakMin: 15,
  sessionsBeforeLongBreak: 4,
  autoStartBreaks: false,
  autoStartSessions: false,
  soundNotifications: true,
  browserNotifications: false,
  deepFocusHideUi: true,
  dailyGoalMinutes: 120,
  weeklyGoalMinutes: 840,
  streakWeekendPause: false,
  defaultEnvironment: "minimal-black",
  environmentBrightness: 100,
  distractionDomains: [],
  focusRemindersEnabled: true,
  soundMasterVolume: 0.7,
  soundVolumes: {},
};

export function createDefaultProfile(id = "local", email = ""): UserProfile {
  return {
    id,
    email,
    fullName: "Focused Learner",
    studyField: "",
    bio: "",
    xp: 0,
    level: 1,
    createdAt: "",
    updatedAt: "",
  };
}

export function createDefaultCourseProgress(startDate = ""): CourseProgress {
  return {
    courseId: "pen-200",
    startDate,
    completedTopics: [],
    dailyActiveStage: {},
  };
}

export function createEmptyWorkspace(id = "local", email = ""): WorkspaceSnapshot {
  return {
    profile: createDefaultProfile(id, email),
    tasks: [],
    sessions: [],
    notes: [],
    dailyGoals: [],
    soundPresets: [],
    distractionLogs: [],
    unlockedAchievements: [],
    courseProgress: createDefaultCourseProgress(""),
    settings: { ...DEFAULT_SETTINGS },
    isDemoData: false,
  };
}

export function createDefaultTimerState(): PersistedTimerState {
  return {
    mode: "countdown",
    sessionType: "focus",
    status: "idle",
    taskId: null,
    plannedDurationSec: 30 * 60,
    startedAtMs: null,
    accumulatedSec: 0,
    targetEndMs: null,
    completedPomodorosInCycle: 0,
    pauseCountThisSession: 0,
    distractionCountThisSession: 0,
    sessionStartIso: null,
    customFocusMinutes: 40,
    customBreakMinutes: 10,
  };
}
