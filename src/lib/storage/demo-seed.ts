import { toLocalDateKey } from "@/lib/format";
import {
  DEFAULT_SETTINGS,
  createDefaultCourseProgress,
  createDefaultProfile,
} from "./defaults";
import { computeLevelFromXp, evaluateAchievements, calculateSessionXp } from "@/lib/analytics/metrics";
import type { FocusSession, Note, Task, WorkspaceSnapshot } from "@/lib/types";

/**
 * Generates an explicitly-labeled demo workspace ONLY when the user clicks
 * "Load Demo Workspace". Production starts completely clean with zero fake records.
 */
export function buildDemoWorkspace(profileId = "local", email = ""): WorkspaceSnapshot {
  const now = new Date();
  const daysAgo = (d: number, hour = 10, min = 0) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - d);
    dt.setHours(hour, min, 0, 0);
    return dt;
  };

  const t1Id = crypto.randomUUID();
  const t2Id = crypto.randomUUID();
  const t3Id = crypto.randomUUID();
  const t4Id = crypto.randomUUID();

  const tasks: Task[] = [
    {
      id: t1Id,
      title: "Review Distributed Systems Consensus Notes",
      description: "Summarize Raft leader election safety proofs and log replication edge cases.",
      subject: "Computer Science",
      priority: "high",
      status: "in_progress",
      deadline: daysAgo(-1, 18, 0).toISOString(),
      estimatedMinutes: 75,
      actualMinutes: 50,
      isRecurring: false,
      recurrenceRule: null,
      completedAt: null,
      createdAt: daysAgo(3).toISOString(),
      updatedAt: daysAgo(0).toISOString(),
    },
    {
      id: t2Id,
      title: "Linear Algebra Eigenvalue Problem Set",
      description: "Complete problems 1-8 focusing on spectral decomposition.",
      subject: "Mathematics",
      priority: "urgent",
      status: "todo",
      deadline: daysAgo(0, 23, 0).toISOString(),
      estimatedMinutes: 50,
      actualMinutes: 25,
      isRecurring: false,
      recurrenceRule: null,
      completedAt: null,
      createdAt: daysAgo(2).toISOString(),
      updatedAt: daysAgo(0).toISOString(),
    },
    {
      id: t3Id,
      title: "Daily Technical Reading & Recall",
      description: "30 minutes of active recall flashcards and spaced repetition.",
      subject: "Research",
      priority: "medium",
      status: "todo",
      deadline: daysAgo(0, 21, 0).toISOString(),
      estimatedMinutes: 30,
      actualMinutes: 0,
      isRecurring: true,
      recurrenceRule: "daily",
      completedAt: null,
      createdAt: daysAgo(5).toISOString(),
      updatedAt: daysAgo(1).toISOString(),
    },
    {
      id: t4Id,
      title: "Write System Architecture Memo",
      description: "Draft clean storage repository spec and state transitions.",
      subject: "Engineering",
      priority: "medium",
      status: "completed",
      deadline: daysAgo(1, 17, 0).toISOString(),
      estimatedMinutes: 60,
      actualMinutes: 60,
      isRecurring: false,
      recurrenceRule: null,
      completedAt: daysAgo(1, 16, 15).toISOString(),
      createdAt: daysAgo(4).toISOString(),
      updatedAt: daysAgo(1).toISOString(),
    },
  ];

  const sessionTemplates: Array<{
    dayOffset: number;
    hour: number;
    mins: number;
    subject: string;
    taskId: string | null;
    rating: number;
    distractions: number;
  }> = [
    { dayOffset: 0, hour: 9, mins: 25, subject: "Computer Science", taskId: t1Id, rating: 5, distractions: 0 },
    { dayOffset: 0, hour: 10, mins: 25, subject: "Mathematics", taskId: t2Id, rating: 4, distractions: 1 },
    { dayOffset: 1, hour: 14, mins: 50, subject: "Engineering", taskId: t4Id, rating: 5, distractions: 0 },
    { dayOffset: 1, hour: 16, mins: 25, subject: "Computer Science", taskId: t1Id, rating: 4, distractions: 0 },
    { dayOffset: 2, hour: 9, mins: 45, subject: "Mathematics", taskId: t2Id, rating: 5, distractions: 0 },
    { dayOffset: 3, hour: 11, mins: 25, subject: "Research", taskId: t3Id, rating: 4, distractions: 1 },
    { dayOffset: 4, hour: 15, mins: 50, subject: "Computer Science", taskId: t1Id, rating: 5, distractions: 0 },
    { dayOffset: 5, hour: 10, mins: 30, subject: "Engineering", taskId: t4Id, rating: 4, distractions: 0 },
    { dayOffset: 6, hour: 19, mins: 25, subject: "Mathematics", taskId: t2Id, rating: 4, distractions: 0 },
    { dayOffset: 9, hour: 9, mins: 45, subject: "Computer Science", taskId: t1Id, rating: 5, distractions: 0 },
    { dayOffset: 12, hour: 11, mins: 35, subject: "Research", taskId: t3Id, rating: 4, distractions: 0 },
  ];

  const sessions: FocusSession[] = sessionTemplates.map((tpl) => {
    const start = daysAgo(tpl.dayOffset, tpl.hour, 0);
    const end = new Date(start.getTime() + tpl.mins * 60 * 1000);
    return {
      id: crypto.randomUUID(),
      taskId: tpl.taskId,
      subject: tpl.subject,
      sessionType: "focus",
      mode: tpl.mins === 25 ? "pomodoro" : "long_focus",
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      plannedDurationSec: tpl.mins * 60,
      actualDurationSec: tpl.mins * 60,
      completionStatus: "completed",
      productivityRating: tpl.rating,
      distractionCount: tpl.distractions,
      notes: "",
      createdAt: end.toISOString(),
    };
  });

  const notes: Note[] = [
    {
      id: crypto.randomUUID(),
      taskId: t1Id,
      title: "Raft Safety Invariants",
      content:
        "## Key Invariants\n\n- **Election Safety**: At most one leader can be elected in a given term.\n- **Leader Append-Only**: A leader never overwrites or deletes entries in its log.\n- **Log Matching**: Same index & term implies identical log prefix.",
      tags: ["systems", "consensus"],
      isPinned: true,
      isQuickCapture: false,
      createdAt: daysAgo(2).toISOString(),
      updatedAt: daysAgo(0).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      taskId: t2Id,
      title: "Spectral Theorem Quick Check",
      content: "Every real symmetric matrix is orthogonally diagonalizable with real eigenvalues.",
      tags: ["math", "quick-capture"],
      isPinned: false,
      isQuickCapture: true,
      createdAt: daysAgo(1).toISOString(),
      updatedAt: daysAgo(1).toISOString(),
    },
  ];

  const totalXp = sessions.reduce(
    (acc, s) => acc + calculateSessionXp(s.actualDurationSec, s.distractionCount),
    0
  );
  const { newlyUnlocked } = evaluateAchievements(sessions, []);
  const xpWithBadges = totalXp + newlyUnlocked.length * 50;
  const levelInfo = computeLevelFromXp(xpWithBadges);

  const profile = createDefaultProfile(profileId, email);
  profile.xp = xpWithBadges;
  profile.level = levelInfo.level;
  profile.studyField = "Computer Science & Applied Math";

  return {
    profile,
    tasks,
    sessions,
    notes,
    dailyGoals: [],
    soundPresets: [
      {
        id: crypto.randomUUID(),
        name: "Rainy Library",
        volumes: { rain: 0.45, fireplace: 0.25, brown_noise: 0.2 },
        masterVolume: 0.7,
        createdAt: daysAgo(2).toISOString(),
      },
    ],
    distractionLogs: [
      {
        id: crypto.randomUUID(),
        sessionId: sessions[1]?.id ?? null,
        reason: "phone",
        notes: "Checked message notification briefly",
        loggedAt: daysAgo(0, 10, 15).toISOString(),
      },
    ],
    unlockedAchievements: newlyUnlocked,
    courseProgress: createDefaultCourseProgress(toLocalDateKey()),
    settings: {
      ...DEFAULT_SETTINGS,
      distractionDomains: ["x.com", "reddit.com", "youtube.com"],
    },
    isDemoData: true,
  };
}
