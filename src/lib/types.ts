export type ThemeMode = "dark" | "light" | "system";
export type TimeFormat = "12h" | "24h";

export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "todo" | "in_progress" | "completed";
export type RecurrenceRule = "daily" | "weekdays" | "weekly" | "monthly" | null;

export type TimerMode =
  | "pomodoro"
  | "short_focus"
  | "long_focus"
  | "countdown"
  | "stopwatch"
  | "custom";

export type SessionType = "focus" | "short_break" | "long_break";
export type SessionCompletionStatus = "completed" | "ended_early" | "skipped";

export type FocusEnvironmentId =
  | "minimal-black"
  | "rainy-night"
  | "cozy-library"
  | "forest"
  | "ocean"
  | "midnight-desk"
  | "minimal-white";

export type SoundId =
  | "rain"
  | "thunderstorm"
  | "forest"
  | "ocean"
  | "fireplace"
  | "white_noise"
  | "brown_noise"
  | "pink_noise"
  | "cafe"
  | "wind"
  | "night";

export type DistractionReason =
  | "phone"
  | "social_media"
  | "random_thoughts"
  | "tiredness"
  | "interruption"
  | "other";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  studyField: string;
  bio: string;
  xp: number;
  level: number;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  subject: string;
  priority: TaskPriority;
  status: TaskStatus;
  deadline: string | null;
  estimatedMinutes: number;
  actualMinutes: number;
  isRecurring: boolean;
  recurrenceRule: RecurrenceRule;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FocusSession {
  id: string;
  taskId: string | null;
  subject: string;
  sessionType: SessionType;
  mode: TimerMode;
  startTime: string;
  endTime: string;
  plannedDurationSec: number;
  actualDurationSec: number;
  completionStatus: SessionCompletionStatus;
  productivityRating: number | null;
  distractionCount: number;
  notes: string;
  createdAt: string;
}

export interface Note {
  id: string;
  taskId: string | null;
  title: string;
  content: string;
  tags: string[];
  isPinned: boolean;
  isQuickCapture: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DailyGoal {
  date: string; // YYYY-MM-DD
  targetMinutes: number;
}

export interface SoundPreset {
  id: string;
  name: string;
  volumes: Partial<Record<SoundId, number>>;
  masterVolume: number;
  createdAt: string;
}

export interface DistractionLog {
  id: string;
  sessionId: string | null;
  reason: DistractionReason;
  notes: string;
  loggedAt: string;
}

export interface UserSettings {
  theme: ThemeMode;
  timeFormat: TimeFormat;
  dateFormat: "MMM d, yyyy" | "dd/MM/yyyy" | "yyyy-MM-dd";
  language: string;
  defaultPomodoroMin: number;
  shortBreakMin: number;
  longBreakMin: number;
  sessionsBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartSessions: boolean;
  soundNotifications: boolean;
  browserNotifications: boolean;
  deepFocusHideUi: boolean;
  dailyGoalMinutes: number;
  weeklyGoalMinutes: number;
  streakWeekendPause: boolean;
  defaultEnvironment: FocusEnvironmentId;
  environmentBrightness: number;
  distractionDomains: string[];
  focusRemindersEnabled: boolean;
  soundMasterVolume: number;
  soundVolumes: Partial<Record<SoundId, number>>;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: "milestone" | "volume" | "intensity" | "consistency";
  xpReward: number;
  targetValue: number;
  metricLabel: string;
}

export interface UnlockedAchievement {
  achievementId: string;
  unlockedAt: string;
}

export interface PersistedTimerState {
  mode: TimerMode;
  sessionType: SessionType;
  status: "idle" | "running" | "paused";
  taskId: string | null;
  plannedDurationSec: number;
  startedAtMs: number | null; // Timestamp when current active interval started
  accumulatedSec: number; // Elapsed seconds accumulated before current interval
  targetEndMs: number | null; // For countdown modes while running
  completedPomodorosInCycle: number;
  pauseCountThisSession: number;
  distractionCountThisSession: number;
  sessionStartIso: string | null;
  customFocusMinutes: number;
  customBreakMinutes: number;
  customFocusSeconds?: number;
}

export interface CourseTopicLog {
  topicId: string;
  completedDate: string; // YYYY-MM-DD
  completedAt: string; // ISO timestamp
}

export interface CourseProgress {
  courseId: string;
  startDate: string; // YYYY-MM-DD
  completedTopics: CourseTopicLog[];
  dailyActiveStage: Record<string, string>; // YYYY-MM-DD -> stageId
}

export interface WorkspaceSnapshot {
  profile: UserProfile;
  tasks: Task[];
  sessions: FocusSession[];
  notes: Note[];
  dailyGoals: DailyGoal[];
  soundPresets: SoundPreset[];
  distractionLogs: DistractionLog[];
  unlockedAchievements: UnlockedAchievement[];
  courseProgress: CourseProgress;
  settings: UserSettings;
  isDemoData: boolean;
}
