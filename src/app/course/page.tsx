"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  Plus,
  TrendingUp,
  X,
} from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { LiquidSelect } from "@/components/ui/LiquidSelect";
import { Badge, PageHeader, Surface } from "@/components/ui/primitives";
import { computeMinutesByDate } from "@/lib/analytics/metrics";
import { cn } from "@/lib/cn";
import {
  ALL_COURSE_TOPICS,
  buildCourseWeeks,
  buildTwoMonthTimelineDays,
  COURSE_STAGE_BY_ID,
  COURSE_TOPIC_BY_ID,
  formatHoursOneDecimal,
  PEN200_COURSE,
} from "@/lib/course/pen200";
import { formatMinutesReadable, toLocalDateKey } from "@/lib/format";

type TimelineFilter = "all" | "active" | "current_week";

export default function CoursePage() {
  const { workspace, hydrated, toggleCourseTopicOnDate, setCourseDayStage } = useAppData();
  const todayKey = toLocalDateKey();
  const startDateKey = workspace.courseProgress.startDate || todayKey;

  const [activeView, setActiveView] = useState<"timeline" | string>("timeline");
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>("all");
  const [selectedWeekNum, setSelectedWeekNum] = useState<number>(1);
  const [openTopicPickerDate, setOpenTopicPickerDate] = useState<string | null>(null);
  const [stageAssignDate, setStageAssignDate] = useState<string>(todayKey);

  const minutesByDate = useMemo(
    () => computeMinutesByDate(workspace.sessions),
    [workspace.sessions]
  );

  const timelineDays = useMemo(
    () => buildTwoMonthTimelineDays(startDateKey, todayKey),
    [startDateKey, todayKey]
  );

  const completedTopics = workspace.courseProgress.completedTopics;
  const dailyActiveStage = workspace.courseProgress.dailyActiveStage;

  const completedTopicMap = useMemo(() => {
    const map = new Map<string, { completedDate: string; completedAt: string }>();
    for (const log of completedTopics) {
      map.set(log.topicId, { completedDate: log.completedDate, completedAt: log.completedAt });
    }
    return map;
  }, [completedTopics]);

  const topicsByDate = useMemo(() => {
    const map = new Map<
      string,
      Array<{
        topicId: string;
        code: string;
        title: string;
        stageId: string;
        stageLabel: string;
      }>
    >();
    for (const log of completedTopics) {
      const topic = COURSE_TOPIC_BY_ID.get(log.topicId);
      if (!topic) continue;
      const stage = COURSE_STAGE_BY_ID.get(topic.stageId);
      if (!stage) continue;
      const list = map.get(log.completedDate) ?? [];
      list.push({
        topicId: topic.id,
        code: topic.code,
        title: topic.title,
        stageId: stage.id,
        stageLabel: stage.label,
      });
      map.set(log.completedDate, list);
    }
    return map;
  }, [completedTopics]);

  const weeks = useMemo(
    () =>
      buildCourseWeeks(
        timelineDays,
        minutesByDate,
        completedTopics,
        dailyActiveStage,
        todayKey
      ),
    [timelineDays, minutesByDate, completedTopics, dailyActiveStage, todayKey]
  );

  const selectedWeek = useMemo(
    () => weeks.find((w) => w.weekNumber === selectedWeekNum) ?? weeks[0] ?? null,
    [weeks, selectedWeekNum]
  );

  const courseStats = useMemo(() => {
    let totalCourseMinutes = 0;
    let elapsedDays = 0;
    let activeDays = 0;

    for (const day of timelineDays) {
      const mins = Math.round(minutesByDate.get(day.dateKey) ?? 0);
      totalCourseMinutes += mins;
      if (mins > 0) activeDays += 1;
      if (day.dateKey <= todayKey) elapsedDays += 1;
    }

    const dailyAvgElapsedMinutes =
      elapsedDays > 0 ? Math.round(totalCourseMinutes / elapsedDays) : 0;
    const dailyAvgActiveMinutes =
      activeDays > 0 ? Math.round(totalCourseMinutes / activeDays) : 0;

    const completedStagesCount = PEN200_COURSE.stages.filter(
      (stage) =>
        stage.topics.length > 0 &&
        stage.topics.every((t) => completedTopicMap.has(t.id))
    ).length;

    const totalTopicsCount = ALL_COURSE_TOPICS.length;
    const completedTopicsCount = completedTopics.filter((c) =>
      COURSE_TOPIC_BY_ID.has(c.topicId)
    ).length;

    return {
      totalCourseMinutes,
      elapsedDays,
      activeDays,
      dailyAvgElapsedMinutes,
      dailyAvgActiveMinutes,
      completedStagesCount,
      totalTopicsCount,
      completedTopicsCount,
      overallPercent:
        totalTopicsCount > 0
          ? Math.round((completedTopicsCount / totalTopicsCount) * 100)
          : 0,
    };
  }, [timelineDays, minutesByDate, todayKey, completedTopicMap, completedTopics]);

  const stageMetricsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        completedCount: number;
        totalCount: number;
        percent: number;
        minutesStudied: number;
        studyDays: TimelineDayNodeWithStats[];
      }
    >();

    for (const stage of PEN200_COURSE.stages) {
      const completedCount = stage.topics.filter((t) => completedTopicMap.has(t.id)).length;
      const totalCount = stage.topics.length;
      const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

      let minutesStudied = 0;
      const studyDays: TimelineDayNodeWithStats[] = [];

      for (const day of timelineDays) {
        const dayTopics = (topicsByDate.get(day.dateKey) ?? []).filter(
          (t) => t.stageId === stage.id
        );
        const isTaggedStage = dailyActiveStage[day.dateKey] === stage.id;
        if (isTaggedStage || dayTopics.length > 0) {
          const mins = Math.round(minutesByDate.get(day.dateKey) ?? 0);
          minutesStudied += mins;
          studyDays.push({
            ...day,
            minutes: mins,
            stageId: dailyActiveStage[day.dateKey] ?? stage.id,
            topics: dayTopics,
          });
        }
      }

      map.set(stage.id, {
        completedCount,
        totalCount,
        percent,
        minutesStudied,
        studyDays,
      });
    }

    return map;
  }, [timelineDays, completedTopicMap, topicsByDate, dailyActiveStage, minutesByDate]);

  const currentWeekNumber = useMemo(() => {
    const todayNode = timelineDays.find((d) => d.isToday);
    return todayNode?.weekNumber ?? 1;
  }, [timelineDays]);

  const filteredTimelineDays = useMemo(() => {
    return timelineDays.filter((day) => {
      if (timelineFilter === "current_week") {
        return day.weekNumber === currentWeekNumber;
      }
      if (timelineFilter === "active") {
        const mins = Math.round(minutesByDate.get(day.dateKey) ?? 0);
        const hasTopics = (topicsByDate.get(day.dateKey) ?? []).length > 0;
        const hasStage = Boolean(dailyActiveStage[day.dateKey]);
        return day.isToday || mins > 0 || hasTopics || hasStage;
      }
      return true;
    });
  }, [timelineDays, timelineFilter, currentWeekNumber, minutesByDate, topicsByDate, dailyActiveStage]);

  const stageSelectOptions = useMemo(
    () => [
      { value: "", label: "No Stage" },
      ...PEN200_COURSE.stages.map((s) => ({
        value: s.id,
        label: s.label,
      })),
    ],
    []
  );

  const assignDateOptions = useMemo(
    () =>
      timelineDays.map((d) => ({
        value: d.dateKey,
        label: d.isToday
          ? `Today · ${d.shortDateLabel}`
          : `${d.weekdayLabel.slice(0, 3)}, ${d.shortDateLabel}`,
      })),
    [timelineDays]
  );

  const activeStage =
    activeView !== "timeline" ? COURSE_STAGE_BY_ID.get(activeView) ?? null : null;
  const activeStageStats = activeStage ? stageMetricsMap.get(activeStage.id) ?? null : null;

  const firstDayLabel = timelineDays[0]?.shortDateLabel ?? startDateKey;
  const lastDayLabel = timelineDays[timelineDays.length - 1]?.shortDateLabel ?? "";

  if (!hydrated) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-[28px] bg-surface" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="h-28 rounded-[28px] bg-surface" />
          <div className="h-28 rounded-[28px] bg-surface" />
          <div className="h-28 rounded-[28px] bg-surface" />
          <div className="h-28 rounded-[28px] bg-surface" />
        </div>
        <div className="h-64 rounded-[28px] bg-surface" />
      </div>
    );
  }

  const week1 = weeks[0];

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        title={PEN200_COURSE.title}
        subtitle={`${PEN200_COURSE.subtitle} · ${firstDayLabel} – ${lastDayLabel} (${timelineDays.length} days)`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="info">
              <GraduationCap className="h-3.5 w-3.5" />
              Stages 0–7
            </Badge>
            <Badge tone="neutral" className="tabular-nums">
              {courseStats.completedTopicsCount}/{courseStats.totalTopicsCount} topics ·{" "}
              {courseStats.overallPercent}%
            </Badge>
          </div>
        }
      />

      {/* Top Metrics Summary (Total Hours, Daily Avg, Week 1 Hours, Stages) */}
      <section className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <Surface className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-text-tertiary">
            <span className="text-xs font-medium">Course Study Hours</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
            {formatMinutesReadable(courseStats.totalCourseMinutes)}
          </p>
          <p className="mt-2 text-[11px] text-text-secondary tabular-nums">
            {formatHoursOneDecimal(courseStats.totalCourseMinutes)} logged · {courseStats.activeDays} active{" "}
            {courseStats.activeDays === 1 ? "day" : "days"}
          </p>
        </Surface>

        <Surface className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-text-tertiary">
            <span className="text-xs font-medium">Daily Avg Studying</span>
            <TrendingUp className="h-4 w-4" />
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
            {formatMinutesReadable(courseStats.dailyAvgElapsedMinutes)}
            <span className="text-xs font-normal text-text-secondary"> / day</span>
          </p>
          <p className="mt-2 text-[11px] text-text-secondary tabular-nums">
            Active days avg: {formatMinutesReadable(courseStats.dailyAvgActiveMinutes)}
          </p>
        </Surface>

        <Surface className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-text-tertiary">
            <span className="text-xs font-medium">Week 1 Study</span>
            <CalendarDays className="h-4 w-4" />
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
            {formatMinutesReadable(week1?.totalMinutes ?? 0)}
          </p>
          <p className="mt-2 text-[11px] text-text-secondary tabular-nums">
            {week1?.topicsCovered.length ?? 0} topics covered · Avg{" "}
            {formatMinutesReadable(week1?.dailyAverageMinutes ?? 0)}/day
          </p>
        </Surface>

        <Surface className="p-4 sm:p-5">
          <div className="flex items-center justify-between text-text-tertiary">
            <span className="text-xs font-medium">Stages Completed</span>
            <Layers className="h-4 w-4" />
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
            {courseStats.completedStagesCount}{" "}
            <span className="text-sm font-normal text-text-secondary">/ 8</span>
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
            <div
              className="h-full rounded-full bg-accent-solid transition-all duration-300"
              style={{ width: `${courseStats.overallPercent}%` }}
            />
          </div>
        </Surface>
      </section>

      {/* Weekly Breakdown Section (Week 1 + Week 2..9) */}
      <Surface className="p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Weekly Study Summary</h2>
            <p className="text-xs text-text-secondary">
              Inspect study hours, daily average, and topics covered in Week 1 and across your 2-month plan.
            </p>
          </div>
        </div>

        {/* Week Selector Pills */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {weeks.map((week) => {
            const active = selectedWeek?.weekNumber === week.weekNumber;
            return (
              <button
                key={week.weekNumber}
                type="button"
                onClick={() => setSelectedWeekNum(week.weekNumber)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer active:scale-[0.97]",
                  active
                    ? "border-accent-solid bg-accent-solid text-accent-solid-fg"
                    : "border-border-subtle bg-elevated/70 text-text-secondary hover:text-text-primary"
                )}
              >
                {week.label}
                {week.totalMinutes > 0 ? ` · ${formatMinutesReadable(week.totalMinutes)}` : ""}
              </button>
            );
          })}
        </div>

        {selectedWeek ? (
          <div className="mt-4 grid gap-4 rounded-[22px] border border-border-subtle bg-elevated/45 p-4 sm:p-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                    {selectedWeek.label}
                  </p>
                  <p className="text-sm font-semibold text-text-primary">
                    {selectedWeek.dateRangeLabel}
                  </p>
                </div>
                <Badge tone="neutral">{selectedWeek.activeStudyDays} active days</Badge>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-surface p-3 border border-border-subtle">
                  <p className="text-[11px] text-text-tertiary">Study Hours</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {formatMinutesReadable(selectedWeek.totalMinutes)}
                  </p>
                  <p className="text-[10px] text-text-tertiary tabular-nums">
                    {formatHoursOneDecimal(selectedWeek.totalMinutes)}
                  </p>
                </div>
                <div className="rounded-2xl bg-surface p-3 border border-border-subtle">
                  <p className="text-[11px] text-text-tertiary">Daily Avg</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {formatMinutesReadable(selectedWeek.dailyAverageMinutes)}
                  </p>
                  <p className="text-[10px] text-text-tertiary">per elapsed day</p>
                </div>
              </div>

              {selectedWeek.stagesTouched.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-text-tertiary mr-1">Stages:</span>
                  {selectedWeek.stagesTouched.map((st) => (
                    <Badge key={st.id} tone="info">
                      {st.label}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="lg:col-span-7 lg:border-l lg:border-border-subtle lg:pl-5">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-xs font-semibold text-text-primary">
                  Topics Covered in {selectedWeek.label}
                </p>
                <span className="text-[11px] text-text-tertiary tabular-nums">
                  {selectedWeek.topicsCovered.length} covered
                </span>
              </div>

              {selectedWeek.topicsCovered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border-subtle px-4 py-6 text-center text-xs text-text-tertiary">
                  No topics selected in {selectedWeek.label} yet. Select completed topics on any day in the timeline below.
                </div>
              ) : (
                <ul className="space-y-2">
                  {selectedWeek.topicsCovered.map(({ log, topic, stage, shortDateLabel }) => (
                    <li
                      key={`${log.topicId}-${log.completedDate}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge tone="neutral">{stage.label}</Badge>
                          <span className="truncate text-xs font-medium text-text-primary">
                            {topic.code} · {topic.title}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] text-text-tertiary tabular-nums">
                        {shortDateLabel}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Surface>

      {/* Master Timeline vs Individual Stage 0-7 Timelines */}
      <Surface className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 border-b border-border-subtle pb-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                {activeStage ? activeStage.title : "2-Month Vertical Roadmap"}
              </h2>
              <p className="text-xs text-text-secondary">
                {activeStage
                  ? activeStage.description
                  : "Day-by-day vertical timeline from today through 2 months. Select stages & pre-added topics."}
              </p>
            </div>
            {activeView === "timeline" ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: `All (${timelineDays.length}d)` },
                    { id: "current_week", label: `Week ${currentWeekNumber}` },
                    { id: "active", label: "Active Days" },
                  ] as Array<{ id: TimelineFilter; label: string }>
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTimelineFilter(f.id)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer",
                      timelineFilter === f.id
                        ? "bg-elevated text-text-primary border border-border-strong"
                        : "text-text-tertiary hover:text-text-secondary"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Stage Selector Bar: All (2-Month Timeline) + Stage 0 to Stage 7 */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setActiveView("timeline")}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer active:scale-[0.97]",
                activeView === "timeline"
                  ? "border-accent-solid bg-accent-solid text-accent-solid-fg"
                  : "border-border-subtle bg-elevated/70 text-text-secondary hover:text-text-primary"
              )}
            >
              2-Month Timeline
            </button>
            {PEN200_COURSE.stages.map((stage) => {
              const stStats = stageMetricsMap.get(stage.id);
              const isSelected = activeView === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveView(stage.id)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer active:scale-[0.97]",
                    isSelected
                      ? "border-accent-solid bg-accent-solid text-accent-solid-fg"
                      : "border-border-subtle bg-elevated/70 text-text-secondary hover:text-text-primary"
                  )}
                >
                  <span>{stage.label}</span>
                  <span className="opacity-70 tabular-nums text-[10px]">
                    {stStats?.completedCount ?? 0}/{stStats?.totalCount ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* VIEW 1: MASTER 2-MONTH VERTICAL TIMELINE */}
        {activeView === "timeline" ? (
          <div className="relative mt-6 pl-5 sm:pl-7 space-y-4">
            {/* Vertical Timeline Spine */}
            <div
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-[7px] sm:left-[11px] w-px bg-border-subtle"
            />

            {filteredTimelineDays.map((day) => {
              const dayMinutes = Math.round(minutesByDate.get(day.dateKey) ?? 0);
              const dayTopics = topicsByDate.get(day.dateKey) ?? [];
              const dayStageId = dailyActiveStage[day.dateKey] ?? "";
              const pickerOpen = openTopicPickerDate === day.dateKey;
              const isDoneDay = dayMinutes > 0 || dayTopics.length > 0;

              return (
                <div key={day.dateKey} className="relative">
                  {/* Spine Node Dot */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -left-5 sm:-left-7 top-4 flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-colors",
                      day.isToday
                        ? "border-accent-solid bg-accent-solid ring-4 ring-white/10"
                        : isDoneDay
                        ? "border-emerald-400 bg-emerald-400/20"
                        : "border-border-strong bg-surface"
                    )}
                  />

                  <div
                    className={cn(
                      "rounded-[22px] border p-4 transition-colors",
                      day.isToday
                        ? "border-border-strong bg-elevated/70"
                        : isDoneDay
                        ? "border-border-subtle bg-elevated/40"
                        : "border-border-subtle/70 bg-surface"
                    )}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-text-primary">
                          {day.weekdayLabel}, {day.shortDateLabel}
                        </span>
                        {day.isToday ? <Badge tone="info">Today</Badge> : null}
                        <Badge tone="neutral">Day {day.dayNumber}</Badge>
                        <span className="text-[11px] text-text-tertiary">
                          Week {day.weekNumber}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Daily Hours Counter (Synced from Focus Room) */}
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium tabular-nums",
                            dayMinutes > 0
                              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400"
                              : "border-border-subtle bg-elevated text-text-tertiary"
                          )}
                        >
                          <Clock className="h-3 w-3" />
                          {dayMinutes > 0 ? formatMinutesReadable(dayMinutes) : "0m studied"}
                        </span>

                        {/* Stage Select-Only Dropdown */}
                        <LiquidSelect
                          value={dayStageId}
                          onChange={(val) => setCourseDayStage(day.dateKey, val || null)}
                          options={stageSelectOptions}
                          size="sm"
                          align="right"
                          ariaLabel={`Select stage for ${day.shortDateLabel}`}
                        />

                        {/* Toggle Pre-added Topic Selector */}
                        <button
                          type="button"
                          onClick={() =>
                            setOpenTopicPickerDate((prev) =>
                              prev === day.dateKey ? null : day.dateKey
                            )
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border-subtle bg-elevated px-3 text-xs font-medium text-text-primary hover:bg-hover transition cursor-pointer active:scale-[0.97]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Select Topic</span>
                        </button>
                      </div>
                    </div>

                    {/* Completed Topics Chips on this Day */}
                    {dayTopics.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {dayTopics.map((item) => (
                          <button
                            key={item.topicId}
                            type="button"
                            onClick={() => toggleCourseTopicOnDate(item.topicId, day.dateKey)}
                            title="Click to unselect topic from this day"
                            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/15 transition cursor-pointer"
                          >
                            <Check className="h-3 w-3 shrink-0" />
                            <span className="opacity-75">{item.stageLabel}:</span>
                            <span>
                              {item.code} · {item.title}
                            </span>
                            <X className="h-3 w-3 opacity-60 ml-0.5" />
                          </button>
                        ))}
                      </div>
                    ) : null}

                    {/* Inline Select-Only Topic Picker (Grouped by Stages 0-7) */}
                    {pickerOpen ? (
                      <div className="mt-3 rounded-2xl border border-border-strong bg-surface p-3.5 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
                            Select Completed Topic for {day.shortDateLabel}
                          </p>
                          <button
                            type="button"
                            onClick={() => setOpenTopicPickerDate(null)}
                            className="rounded-full p-1 text-text-tertiary hover:bg-elevated hover:text-text-primary cursor-pointer"
                            aria-label="Close topic selector"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          {PEN200_COURSE.stages.map((stage) => (
                            <div
                              key={stage.id}
                              className="rounded-2xl border border-border-subtle bg-elevated/45 p-3 space-y-2"
                            >
                              <p className="text-[11px] font-semibold text-text-secondary">
                                {stage.title}
                              </p>
                              <div className="space-y-1.5">
                                {stage.topics.map((topic) => {
                                  const existing = completedTopicMap.get(topic.id);
                                  const checkedHere = existing?.completedDate === day.dateKey;
                                  const checkedElsewhere =
                                    Boolean(existing) && existing?.completedDate !== day.dateKey;

                                  return (
                                    <button
                                      key={topic.id}
                                      type="button"
                                      onClick={() =>
                                        toggleCourseTopicOnDate(topic.id, day.dateKey)
                                      }
                                      className={cn(
                                        "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition cursor-pointer",
                                        checkedHere
                                          ? "bg-accent-solid text-accent-solid-fg font-medium"
                                          : "bg-surface/80 text-text-secondary hover:bg-elevated hover:text-text-primary"
                                      )}
                                    >
                                      <span className="truncate">
                                        {topic.code} · {topic.title}
                                      </span>
                                      {checkedHere ? (
                                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                      ) : checkedElsewhere ? (
                                        <span className="shrink-0 text-[10px] opacity-65 tabular-nums">
                                          {existing?.completedDate}
                                        </span>
                                      ) : null}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : activeStage && activeStageStats ? (
          /* VIEW 2: DEDICATED INDIVIDUAL STAGE (0-7) VERTICAL TIMELINE */
          <div className="mt-6 space-y-6">
            {/* Stage Metrics Bar */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-border-subtle bg-elevated/45 p-3.5">
                <p className="text-[11px] text-text-tertiary">Stage Progress</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {activeStageStats.completedCount} / {activeStageStats.totalCount}
                </p>
              </div>
              <div className="rounded-2xl border border-border-subtle bg-elevated/45 p-3.5">
                <p className="text-[11px] text-text-tertiary">Completion</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {activeStageStats.percent}%
                </p>
              </div>
              <div className="rounded-2xl border border-border-subtle bg-elevated/45 p-3.5">
                <p className="text-[11px] text-text-tertiary">Hours Logged</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {formatMinutesReadable(activeStageStats.minutesStudied)}
                </p>
              </div>
              <div className="rounded-2xl border border-border-subtle bg-elevated/45 p-3.5">
                <p className="text-[11px] text-text-tertiary">Assign Completion Date</p>
                <div className="mt-1">
                  <LiquidSelect
                    value={stageAssignDate}
                    onChange={setStageAssignDate}
                    options={assignDateOptions}
                    size="sm"
                    fullWidth
                    ariaLabel="Target completion date for topic selection"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Stage Topic Roadmap Spine (Select-Only) */}
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-tertiary mb-3">
                  {activeStage.label} Topics Roadmap
                </p>
                <div className="relative pl-6 space-y-3">
                  <div
                    aria-hidden="true"
                    className="absolute top-2 bottom-2 left-[7px] w-px bg-border-subtle"
                  />
                  {activeStage.topics.map((topic, idx) => {
                    const log = completedTopicMap.get(topic.id);
                    const done = Boolean(log);
                    return (
                      <div key={topic.id} className="relative">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute -left-6 top-3.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border",
                            done
                              ? "border-emerald-400 bg-emerald-400 text-zinc-950"
                              : "border-border-strong bg-surface"
                          )}
                        >
                          {done ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : null}
                        </span>

                        <div
                          className={cn(
                            "flex flex-col gap-2.5 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:justify-between",
                            done
                              ? "border-emerald-500/25 bg-emerald-500/8"
                              : "border-border-subtle bg-elevated/40"
                          )}
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-text-tertiary">
                              Topic {idx + 1} · {topic.code}
                            </p>
                            <p className="text-sm font-medium text-text-primary">{topic.title}</p>
                            {log ? (
                              <p className="mt-0.5 text-[11px] text-emerald-400 tabular-nums">
                                Completed on {log.completedDate}
                              </p>
                            ) : null}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              toggleCourseTopicOnDate(
                                topic.id,
                                log ? log.completedDate : stageAssignDate
                              )
                            }
                            className={cn(
                              "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer active:scale-[0.97]",
                              done
                                ? "border border-border-subtle bg-surface text-text-secondary hover:text-text-primary"
                                : "bg-accent-solid text-accent-solid-fg hover:opacity-90"
                            )}
                          >
                            {done ? "Unselect" : "Mark Completed"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Stage Daily Activity Timeline */}
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-tertiary mb-3">
                  {activeStage.label} Daily Activity Timeline
                </p>
                {activeStageStats.studyDays.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border-subtle p-6 text-center text-xs text-text-tertiary">
                    <BookOpen className="mx-auto mb-2 h-5 w-5 opacity-60" />
                    No days logged for {activeStage.label} yet. Mark a topic completed or tag{" "}
                    {activeStage.label} on any day in the 2-Month Timeline.
                  </div>
                ) : (
                  <div className="relative pl-5 space-y-3">
                    <div
                      aria-hidden="true"
                      className="absolute top-2 bottom-2 left-[7px] w-px bg-border-subtle"
                    />
                    {activeStageStats.studyDays.map((d) => (
                      <div key={d.dateKey} className="relative">
                        <span
                          aria-hidden="true"
                          className="absolute -left-5 top-3.5 h-3.5 w-3.5 rounded-full border border-border-strong bg-elevated"
                        />
                        <div className="rounded-2xl border border-border-subtle bg-elevated/45 p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-text-primary">
                              {d.weekdayLabel}, {d.shortDateLabel}
                            </p>
                            <Badge tone={d.minutes > 0 ? "success" : "neutral"}>
                              {d.minutes > 0 ? formatMinutesReadable(d.minutes) : "0m"}
                            </Badge>
                          </div>
                          {d.topics.length > 0 ? (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {d.topics.map((t) => (
                                <Badge key={t.topicId} tone="neutral">
                                  {t.code} · {t.title}
                                </Badge>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </Surface>
    </div>
  );
}

interface TimelineDayNodeWithStats {
  dateKey: string;
  dayNumber: number;
  weekNumber: number;
  weekdayLabel: string;
  shortDateLabel: string;
  fullDateLabel: string;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  minutes: number;
  stageId: string;
  topics: Array<{
    topicId: string;
    code: string;
    title: string;
    stageId: string;
    stageLabel: string;
  }>;
}
