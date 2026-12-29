import { toLocalDateKey } from "@/lib/format";
import type { CourseTopicLog } from "@/lib/types";

export interface CourseTopicDefinition {
  id: string;
  stageId: string;
  code: string;
  title: string;
}

export interface CourseStageDefinition {
  id: string;
  number: number;
  label: string;
  title: string;
  description: string;
  topics: CourseTopicDefinition[];
}

export interface CourseDefinition {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  durationMonths: number;
  stages: CourseStageDefinition[];
}

/**
 * Pre-configured PEN-200 curriculum structure (Stages 0-7).
 * Topics are select-only by learners; final syllabus details can be updated here directly.
 */
export const PEN200_COURSE: CourseDefinition = {
  id: "pen-200",
  code: "PEN-200",
  title: "PEN-200 · Cyber Security",
  subtitle: "2-Month Structured Study Roadmap · Stages 0 to 7",
  durationMonths: 2,
  stages: [
    {
      id: "stage-0",
      number: 0,
      label: "Stage 0",
      title: "Stage 0 · Foundations & Environment",
      description: "Initial setup, Kali workflow & foundational concepts (ready for your exact Stage 0 topics).",
      topics: [
        { id: "s0-t1", stageId: "stage-0", code: "0.1", title: "Stage 0 · Topic 1 (Awaiting Syllabus)" },
        { id: "s0-t2", stageId: "stage-0", code: "0.2", title: "Stage 0 · Topic 2 (Awaiting Syllabus)" },
      ],
    },
    {
      id: "stage-1",
      number: 1,
      label: "Stage 1",
      title: "Stage 1 · Core Module",
      description: "Dedicated Stage 1 timeline & topic checklist (ready for your exact Stage 1 topics).",
      topics: [
        { id: "s1-t1", stageId: "stage-1", code: "1.1", title: "Stage 1 · Topic 1 (Awaiting Syllabus)" },
        { id: "s1-t2", stageId: "stage-1", code: "1.2", title: "Stage 1 · Topic 2 (Awaiting Syllabus)" },
      ],
    },
    {
      id: "stage-2",
      number: 2,
      label: "Stage 2",
      title: "Stage 2 · Core Module",
      description: "Dedicated Stage 2 timeline & topic checklist (ready for your exact Stage 2 topics).",
      topics: [
        { id: "s2-t1", stageId: "stage-2", code: "2.1", title: "Stage 2 · Topic 1 (Awaiting Syllabus)" },
        { id: "s2-t2", stageId: "stage-2", code: "2.2", title: "Stage 2 · Topic 2 (Awaiting Syllabus)" },
      ],
    },
    {
      id: "stage-3",
      number: 3,
      label: "Stage 3",
      title: "Stage 3 · Core Module",
      description: "Dedicated Stage 3 timeline & topic checklist (ready for your exact Stage 3 topics).",
      topics: [
        { id: "s3-t1", stageId: "stage-3", code: "3.1", title: "Stage 3 · Topic 1 (Awaiting Syllabus)" },
        { id: "s3-t2", stageId: "stage-3", code: "3.2", title: "Stage 3 · Topic 2 (Awaiting Syllabus)" },
      ],
    },
    {
      id: "stage-4",
      number: 4,
      label: "Stage 4",
      title: "Stage 4 · Core Module",
      description: "Dedicated Stage 4 timeline & topic checklist (ready for your exact Stage 4 topics).",
      topics: [
        { id: "s4-t1", stageId: "stage-4", code: "4.1", title: "Stage 4 · Topic 1 (Awaiting Syllabus)" },
        { id: "s4-t2", stageId: "stage-4", code: "4.2", title: "Stage 4 · Topic 2 (Awaiting Syllabus)" },
      ],
    },
    {
      id: "stage-5",
      number: 5,
      label: "Stage 5",
      title: "Stage 5 · Core Module",
      description: "Dedicated Stage 5 timeline & topic checklist (ready for your exact Stage 5 topics).",
      topics: [
        { id: "s5-t1", stageId: "stage-5", code: "5.1", title: "Stage 5 · Topic 1 (Awaiting Syllabus)" },
        { id: "s5-t2", stageId: "stage-5", code: "5.2", title: "Stage 5 · Topic 2 (Awaiting Syllabus)" },
      ],
    },
    {
      id: "stage-6",
      number: 6,
      label: "Stage 6",
      title: "Stage 6 · Core Module",
      description: "Dedicated Stage 6 timeline & topic checklist (ready for your exact Stage 6 topics).",
      topics: [
        { id: "s6-t1", stageId: "stage-6", code: "6.1", title: "Stage 6 · Topic 1 (Awaiting Syllabus)" },
        { id: "s6-t2", stageId: "stage-6", code: "6.2", title: "Stage 6 · Topic 2 (Awaiting Syllabus)" },
      ],
    },
    {
      id: "stage-7",
      number: 7,
      label: "Stage 7",
      title: "Stage 7 · Capstone & Labs",
      description: "Dedicated Stage 7 timeline & topic checklist (ready for your exact Stage 7 topics).",
      topics: [
        { id: "s7-t1", stageId: "stage-7", code: "7.1", title: "Stage 7 · Topic 1 (Awaiting Syllabus)" },
        { id: "s7-t2", stageId: "stage-7", code: "7.2", title: "Stage 7 · Topic 2 (Awaiting Syllabus)" },
      ],
    },
  ],
};

export const ALL_COURSE_TOPICS: CourseTopicDefinition[] = PEN200_COURSE.stages.flatMap(
  (stage) => stage.topics
);

export const COURSE_TOPIC_BY_ID = new Map<string, CourseTopicDefinition>(
  ALL_COURSE_TOPICS.map((topic) => [topic.id, topic])
);

export const COURSE_STAGE_BY_ID = new Map<string, CourseStageDefinition>(
  PEN200_COURSE.stages.map((stage) => [stage.id, stage])
);

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export interface TimelineDayNode {
  dateKey: string;
  dayNumber: number;
  weekNumber: number;
  weekdayLabel: string;
  shortDateLabel: string;
  fullDateLabel: string;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
}

export function buildTwoMonthTimelineDays(
  startDateKey: string,
  todayKey = toLocalDateKey()
): TimelineDayNode[] {
  const safeStart = startDateKey || todayKey;
  const start = parseLocalDateKey(safeStart);
  const end = new Date(start.getFullYear(), start.getMonth() + PEN200_COURSE.durationMonths, start.getDate());

  const days: TimelineDayNode[] = [];
  const cursor = new Date(start);
  let index = 0;

  while (cursor.getTime() <= end.getTime()) {
    const dateKey = toLocalDateKey(cursor);
    const dayNumber = index + 1;
    const weekNumber = Math.floor(index / 7) + 1;

    days.push({
      dateKey,
      dayNumber,
      weekNumber,
      weekdayLabel: cursor.toLocaleDateString("en-US", { weekday: "long" }),
      shortDateLabel: cursor.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      fullDateLabel: cursor.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      isToday: dateKey === todayKey,
      isPast: dateKey < todayKey,
      isFuture: dateKey > todayKey,
    });

    cursor.setDate(cursor.getDate() + 1);
    index += 1;
  }

  return days;
}

export interface CourseWeekSummary {
  weekNumber: number;
  label: string;
  dateRangeLabel: string;
  totalMinutes: number;
  elapsedDayCount: number;
  activeStudyDays: number;
  dailyAverageMinutes: number;
  stagesTouched: CourseStageDefinition[];
  topicsCovered: Array<{
    log: CourseTopicLog;
    topic: CourseTopicDefinition;
    stage: CourseStageDefinition;
    shortDateLabel: string;
  }>;
}

export function buildCourseWeeks(
  days: TimelineDayNode[],
  minutesByDate: Map<string, number>,
  completedTopics: CourseTopicLog[],
  dailyActiveStage: Record<string, string>,
  todayKey = toLocalDateKey()
): CourseWeekSummary[] {
  const weekBuckets = new Map<number, TimelineDayNode[]>();
  for (const day of days) {
    const list = weekBuckets.get(day.weekNumber) ?? [];
    list.push(day);
    weekBuckets.set(day.weekNumber, list);
  }

  const dayMap = new Map(days.map((d) => [d.dateKey, d]));

  return Array.from(weekBuckets.entries()).map(([weekNumber, weekDays]) => {
    const first = weekDays[0];
    const last = weekDays[weekDays.length - 1];
    const weekDateKeys = new Set(weekDays.map((d) => d.dateKey));

    let totalMinutes = 0;
    let activeStudyDays = 0;
    let elapsedDayCount = 0;
    const stageIdSet = new Set<string>();

    for (const day of weekDays) {
      const mins = Math.round(minutesByDate.get(day.dateKey) ?? 0);
      totalMinutes += mins;
      if (mins > 0) activeStudyDays += 1;
      if (day.dateKey <= todayKey) elapsedDayCount += 1;
      const taggedStage = dailyActiveStage[day.dateKey];
      if (taggedStage) stageIdSet.add(taggedStage);
    }

    const topicsCovered: CourseWeekSummary["topicsCovered"] = [];
    for (const log of completedTopics) {
      if (!weekDateKeys.has(log.completedDate)) continue;
      const topic = COURSE_TOPIC_BY_ID.get(log.topicId);
      if (!topic) continue;
      const stage = COURSE_STAGE_BY_ID.get(topic.stageId);
      if (!stage) continue;
      stageIdSet.add(stage.id);
      const dayNode = dayMap.get(log.completedDate);
      topicsCovered.push({
        log,
        topic,
        stage,
        shortDateLabel: dayNode ? `${dayNode.shortDateLabel} (${dayNode.weekdayLabel.slice(0, 3)})` : log.completedDate,
      });
    }

    const stagesTouched = PEN200_COURSE.stages.filter((s) => stageIdSet.has(s.id));
    const avgDivisor = Math.max(1, elapsedDayCount);

    return {
      weekNumber,
      label: `Week ${weekNumber}`,
      dateRangeLabel: `${first.shortDateLabel} – ${last.shortDateLabel}`,
      totalMinutes,
      elapsedDayCount,
      activeStudyDays,
      dailyAverageMinutes: elapsedDayCount > 0 ? Math.round(totalMinutes / avgDivisor) : 0,
      stagesTouched,
      topicsCovered,
    };
  });
}

export function formatHoursOneDecimal(minutes: number): string {
  const hrs = minutes / 60;
  return `${hrs.toFixed(1)}h`;
}
