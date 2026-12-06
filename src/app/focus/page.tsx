"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { useSound } from "@/components/providers/SoundProvider";
import { useTimer } from "@/components/providers/TimerProvider";
import {
  FOCUS_ENVIRONMENTS,
  FocusEnvironmentBackdrop,
} from "@/components/focus/FocusEnvironments";
import { QuickCaptureDrawer } from "@/components/focus/QuickCaptureDrawer";
import { Button, Modal } from "@/components/ui/primitives";
import { SOUND_CHANNELS } from "@/lib/audio/sounds-catalog";
import { cn } from "@/lib/cn";
import { formatClockTime, formatDurationSeconds } from "@/lib/format";
import type { DistractionReason, FocusEnvironmentId, TimerMode } from "@/lib/types";

const TIMER_MODES: Array<{ id: TimerMode; label: string; hint: string }> = [
  { id: "pomodoro", label: "Pomodoro", hint: "25m / 5m" },
  { id: "short_focus", label: "Short Focus", hint: "15m" },
  { id: "long_focus", label: "Long Focus", hint: "50m" },
  { id: "countdown", label: "Countdown", hint: "30m" },
  { id: "stopwatch", label: "Stopwatch", hint: "Open" },
  { id: "custom", label: "Custom", hint: "Configurable" },
];

const DISTRACTION_REASONS: Array<{ id: DistractionReason; label: string }> = [
  { id: "phone", label: "Phone distraction" },
  { id: "social_media", label: "Social media" },
  { id: "random_thoughts", label: "Random thoughts" },
  { id: "tiredness", label: "Tiredness" },
  { id: "interruption", label: "External interruption" },
  { id: "other", label: "Other" },
];

export default function FocusRoomPage() {
  const { workspace, updateSettings } = useAppData();
  const {
    timer,
    displaySeconds,
    progressRatio,
    setMode,
    setTaskId,
    start,
    pause,
    resume,
    reset,
    addMinutes,
    skipSession,
    endSessionEarly,
    recordDistractionInSession,
  } = useTimer();
  const { activeSounds, volumes, toggleSound, setSoundVolume, stopAllSounds, isAnyPlaying } =
    useSound();

  const containerRef = useRef<HTMLDivElement>(null);
  const [deepFocus, setDeepFocus] = useState(false);
  const [hideControls, setHideControls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [soundDrawerOpen, setSoundDrawerOpen] = useState(false);
  const [envMenuOpen, setEnvMenuOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [distractionModalOpen, setDistractionModalOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);

  const [customFocusInput, setCustomFocusInput] = useState(timer.customFocusMinutes);
  const [customBreakInput, setCustomBreakInput] = useState(timer.customBreakMinutes);
  const [distractionReason, setDistractionReason] = useState<DistractionReason>("phone");
  const [distractionNotes, setDistractionNotes] = useState("");

  const envId: FocusEnvironmentId = workspace.settings.defaultEnvironment ?? "minimal-black";
  const envMeta = FOCUS_ENVIRONMENTS.find((e) => e.id === envId) ?? FOCUS_ENVIRONMENTS[0];
  const isLightEnv = envMeta.isLight;

  useEffect(() => {
    const immediate = window.setTimeout(() => setNow(new Date()), 0);
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await (containerRef.current ?? document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked in non-user gesture or restricted iframes
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (timer.status === "idle") start();
        else if (timer.status === "running") pause();
        else resume();
      } else if (e.key.toLowerCase() === "r" && timer.status !== "running") {
        reset();
      } else if (e.key.toLowerCase() === "f") {
        void toggleFullscreen();
      } else if (e.key.toLowerCase() === "d") {
        setDeepFocus((prev) => !prev);
      } else if (e.key.toLowerCase() === "h") {
        setHideControls((prev) => !prev);
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        setQuickCaptureOpen(true);
      } else if (e.key === "Escape") {
        setDeepFocus(false);
        setHideControls(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [timer.status, start, pause, resume, reset, toggleFullscreen]);

  const activeTask = workspace.tasks.find((t) => t.id === timer.taskId);
  const openTasks = workspace.tasks.filter((t) => t.status !== "completed");

  const sessionTypeLabel =
    timer.sessionType === "focus"
      ? "Focus Session"
      : timer.sessionType === "short_break"
      ? "Short Break"
      : "Long Break";

  const textMain = isLightEnv ? "text-zinc-900" : "text-zinc-100";
  const textSub = isLightEnv ? "text-zinc-600" : "text-zinc-400";
  const panelBg = isLightEnv
    ? "bg-black/[0.05] border-black/10 text-zinc-900"
    : "bg-white/[0.06] border-white/10 text-zinc-100";

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex flex-col justify-between overflow-hidden transition-all duration-300",
        deepFocus
          ? "fixed inset-0 z-40 min-h-screen p-5 sm:p-8 md:p-10"
          : "min-h-[calc(100vh-11rem)] md:min-h-[calc(100vh-8.5rem)] rounded-[32px] border border-border-subtle p-4 sm:p-6 md:p-8"
      )}
    >
      <FocusEnvironmentBackdrop
        environment={envId}
        brightness={workspace.settings.environmentBrightness ?? 100}
      />

      {/* Top HUD Bar */}
      <div
        className={cn(
          "relative z-20 flex flex-wrap items-center justify-between gap-2.5 transition-opacity duration-300",
          hideControls ? "opacity-0 pointer-events-none" : "opacity-100"
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-xl",
              panelBg
            )}
          >
            <span>{sessionTypeLabel}</span>
            {now ? (
              <span className={cn("tabular-nums opacity-60", textSub)}>
                · {formatClockTime(now, workspace.settings.timeFormat)}
              </span>
            ) : null}
          </span>
          {workspace.settings.focusRemindersEnabled &&
          workspace.settings.distractionDomains.length > 0 &&
          timer.status === "running" ? (
            <span
              className={cn(
                "hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] backdrop-blur-xl",
                panelBg
              )}
              title="Configured focus reminder list"
            >
              <ShieldAlert className="h-3 w-3" />
              Avoid: {workspace.settings.distractionDomains.slice(0, 2).join(", ")}
            </span>
          ) : null}
        </div>

        <div
          className={cn(
            "inline-flex items-center gap-0.5 rounded-full border p-1 backdrop-blur-xl",
            panelBg
          )}
        >
          <button
            onClick={() => setQuickCaptureOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition hover:bg-white/10 active:scale-[0.97] cursor-pointer"
            title="Quick Capture Note (N)"
          >
            <Zap className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Capture</span>
          </button>

          <button
            onClick={() => setSoundDrawerOpen((p) => !p)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition hover:bg-white/10 active:scale-[0.97] cursor-pointer"
            title="Ambient Sound Controls"
          >
            {isAnyPlaying ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isAnyPlaying ? "Audio On" : "Sounds"}</span>
          </button>

          <button
            onClick={() => setDeepFocus((p) => !p)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition active:scale-[0.97] cursor-pointer",
              deepFocus
                ? isLightEnv
                  ? "bg-zinc-900 text-white"
                  : "bg-white text-zinc-950"
                : "hover:bg-white/10"
            )}
            title="Deep Focus Mode (D)"
          >
            {deepFocus ? "Exit Focus" : "Deep Focus"}
          </button>

          <button
            onClick={() => setHideControls((p) => !p)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/10 active:scale-[0.97] cursor-pointer"
            aria-label="Hide controls"
            title="Hide Controls (H)"
          >
            <EyeOff className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={() => void toggleFullscreen()}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/10 active:scale-[0.97] cursor-pointer"
            aria-label="Toggle fullscreen"
            title="Fullscreen (F)"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Subtle Floating Reveal Button when controls are hidden */}
      {hideControls ? (
        <button
          onClick={() => setHideControls(false)}
          className={cn(
            "fixed right-5 top-5 z-50 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium backdrop-blur-md cursor-pointer",
            panelBg
          )}
        >
          <Eye className="h-3.5 w-3.5" />
          Show Controls
        </button>
      ) : null}

      {/* Center Timer Stage */}
      <div className="relative z-10 mx-auto my-auto flex w-full max-w-2xl flex-col items-center py-6 sm:py-8 text-center">
        {/* Mode Switcher (Hidden in Deep Focus while running) */}
        {!deepFocus && !hideControls ? (
          <div className="mb-6 flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-white/10 bg-black/25 p-1.5 backdrop-blur-xl">
            {TIMER_MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  if (m.id === "custom") {
                    setCustomModalOpen(true);
                  } else {
                    setMode(m.id);
                  }
                }}
                disabled={timer.status === "running"}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition active:scale-[0.97] cursor-pointer disabled:opacity-50",
                  timer.mode === m.id
                    ? isLightEnv
                      ? "bg-zinc-900 text-white shadow-sm"
                      : "bg-white text-zinc-950 shadow-sm"
                    : cn(textSub, "hover:opacity-85")
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        ) : null}

        {/* Linked Task Selector / Current Task Display */}
        <div className="mb-3 w-full flex justify-center">
          {deepFocus || timer.status === "running" ? (
            <p className={cn("text-sm font-medium max-w-sm truncate px-4", textSub)}>
              {activeTask ? activeTask.title : "Open Focus Session"}
            </p>
          ) : (
            <div className="relative inline-flex items-center">
              <select
                value={timer.taskId ?? ""}
                onChange={(e) => setTaskId(e.target.value || null)}
                aria-label="Link task to focus session"
                className={cn(
                  "appearance-none max-w-[88vw] sm:max-w-sm truncate rounded-full border pl-4 pr-9 py-2 text-xs font-medium backdrop-blur-xl focus:outline-none cursor-pointer",
                  panelBg
                )}
              >
                <option value="" className="bg-zinc-900 text-zinc-100">
                  No linked task (general study)
                </option>
                {openTasks.map((t) => (
                  <option key={t.id} value={t.id} className="bg-zinc-900 text-zinc-100">
                    {t.title} ({t.subject})
                  </option>
                ))}
              </select>
              <ChevronDown
                className={cn("pointer-events-none absolute right-3 h-3.5 w-3.5 opacity-70", textSub)}
              />
            </div>
          )}
        </div>

        {/* Large Apple-style Bold Precision Countdown / Stopwatch */}
        <div
          className={cn(
            "font-sans text-[4.5rem] leading-none font-bold tracking-[-0.04em] tabular-nums sm:text-[6.75rem] md:text-[8.25rem]",
            textMain
          )}
        >
          {formatDurationSeconds(displaySeconds)}
        </div>

        {/* Minimal Session Progress Bar */}
        {timer.mode !== "stopwatch" ? (
          <div className="mt-6 w-full max-w-[260px] sm:max-w-sm">
            <div
              className={cn(
                "h-1.5 w-full overflow-hidden rounded-full",
                isLightEnv ? "bg-black/10" : "bg-white/10"
              )}
            >
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  isLightEnv ? "bg-zinc-900" : "bg-white"
                )}
                style={{ width: `${Math.round(progressRatio * 100)}%` }}
              />
            </div>
            {timer.mode === "pomodoro" ? (
              <p className={cn("mt-2 text-[11px] tabular-nums", textSub)}>
                Cycle {(timer.completedPomodorosInCycle % workspace.settings.sessionsBeforeLongBreak) + 1}{" "}
                of {workspace.settings.sessionsBeforeLongBreak}
              </p>
            ) : null}
          </div>
        ) : (
          <p className={cn("mt-4 text-xs", textSub)}>Stopwatch running continuously</p>
        )}

        {/* Primary Timer Controls */}
        <div
          className={cn(
            "mt-7 sm:mt-8 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 transition-opacity duration-300",
            hideControls ? "opacity-0 pointer-events-none" : "opacity-100"
          )}
        >
          {timer.status === "idle" && (
            <button
              onClick={start}
              className={cn(
                "inline-flex h-12 items-center gap-2 rounded-full px-8 text-sm font-semibold shadow-sm transition active:scale-[0.97] cursor-pointer",
                isLightEnv ? "bg-zinc-900 text-white" : "bg-white text-zinc-950"
              )}
            >
              <Play className="h-4 w-4 fill-current" />
              Start
            </button>
          )}

          {timer.status === "running" && (
            <button
              onClick={pause}
              className={cn(
                "inline-flex h-12 items-center gap-2 rounded-full px-8 text-sm font-semibold shadow-sm transition active:scale-[0.97] cursor-pointer",
                isLightEnv ? "bg-zinc-900 text-white" : "bg-white text-zinc-950"
              )}
            >
              <Pause className="h-4 w-4" />
              Pause
            </button>
          )}

          {timer.status === "paused" && (
            <button
              onClick={resume}
              className={cn(
                "inline-flex h-12 items-center gap-2 rounded-full px-8 text-sm font-semibold shadow-sm transition active:scale-[0.97] cursor-pointer",
                isLightEnv ? "bg-zinc-900 text-white" : "bg-white text-zinc-950"
              )}
            >
              <Play className="h-4 w-4 fill-current" />
              Resume
            </button>
          )}

          {timer.status !== "idle" && timer.mode !== "stopwatch" ? (
            <button
              onClick={() => addMinutes(5)}
              className={cn(
                "inline-flex h-11 items-center gap-1 rounded-full border px-4 text-xs font-medium backdrop-blur-md active:scale-[0.97] cursor-pointer",
                panelBg
              )}
              title="Add 5 minutes"
            >
              <Plus className="h-3.5 w-3.5" />
              5m
            </button>
          ) : null}

          {timer.status !== "idle" ? (
            <button
              onClick={endSessionEarly}
              className={cn(
                "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-xs font-medium backdrop-blur-md active:scale-[0.97] cursor-pointer",
                panelBg
              )}
              title="End session"
            >
              <Square className="h-3.5 w-3.5" />
              End
            </button>
          ) : null}

          {timer.status !== "idle" && timer.mode !== "stopwatch" ? (
            <button
              onClick={skipSession}
              className={cn(
                "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-xs font-medium backdrop-blur-md active:scale-[0.97] cursor-pointer",
                panelBg
              )}
              title="Skip to next session"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Skip
            </button>
          ) : null}

          {timer.status !== "idle" ? (
            <button
              onClick={reset}
              className={cn(
                "inline-flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md active:scale-[0.97] cursor-pointer",
                panelBg
              )}
              aria-label="Reset timer"
              title="Reset (R)"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          ) : null}

          {timer.status !== "idle" && timer.sessionType === "focus" ? (
            <button
              onClick={() => setDistractionModalOpen(true)}
              className={cn(
                "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-xs font-medium backdrop-blur-md active:scale-[0.97] cursor-pointer",
                panelBg
              )}
              title="Record a distraction"
            >
              <AlertCircle className="h-3.5 w-3.5" />
              Distracted ({timer.distractionCountThisSession})
            </button>
          ) : null}
        </div>
      </div>

      {/* Bottom Clean Atmosphere Selector & Brightness Pill */}
      <div
        className={cn(
          "relative z-20 flex items-center justify-between gap-3 transition-opacity duration-300",
          deepFocus || hideControls ? "opacity-0 pointer-events-none" : "opacity-100"
        )}
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setEnvMenuOpen((p) => !p)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-medium backdrop-blur-xl transition hover:opacity-85 active:scale-[0.97] cursor-pointer",
              panelBg
            )}
          >
            <Sparkles className="h-3.5 w-3.5 opacity-75" />
            <span>{envMeta.name}</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          </button>

          {envMenuOpen ? (
            <div
              className={cn(
                "absolute bottom-12 left-0 z-30 w-64 rounded-[24px] border p-2 shadow-2xl backdrop-blur-2xl",
                isLightEnv
                  ? "border-black/10 bg-white/90 text-zinc-900"
                  : "border-white/12 bg-zinc-950/90 text-zinc-100"
              )}
            >
              <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider opacity-55">
                Atmosphere
              </p>
              <div className="space-y-1">
                {FOCUS_ENVIRONMENTS.map((env) => (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => {
                      updateSettings({ defaultEnvironment: env.id });
                      setEnvMenuOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-full p-1.5 pr-3 text-left text-xs font-medium transition cursor-pointer",
                      envId === env.id
                        ? isLightEnv
                          ? "bg-zinc-900 text-white"
                          : "bg-white text-zinc-950"
                        : isLightEnv
                        ? "hover:bg-black/5"
                        : "hover:bg-white/10"
                    )}
                  >
                    <span
                      className={cn(
                        "h-6 w-6 shrink-0 overflow-hidden rounded-full border border-white/15",
                        env.swatchClass
                      )}
                    >
                      {env.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={env.imageUrl} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </span>
                    <span className="truncate">{env.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div
          className={cn(
            "inline-flex h-9 items-center gap-2.5 rounded-full border px-3.5 backdrop-blur-xl",
            panelBg
          )}
        >
          <Sun className={cn("h-3.5 w-3.5", textSub)} />
          <input
            type="range"
            min={30}
            max={100}
            value={workspace.settings.environmentBrightness ?? 100}
            onChange={(e) =>
              updateSettings({ environmentBrightness: Number(e.target.value) })
            }
            aria-label="Environment brightness"
            className="w-20 sm:w-24 accent-current cursor-pointer"
          />
        </div>
      </div>

      {/* Inline Ambient Sound Mini-Mixer Modal */}
      <Modal
        open={soundDrawerOpen}
        onClose={() => setSoundDrawerOpen(false)}
        title="Room Soundscape"
        subtitle="Mix ambient channels directly inside your focus session."
      >
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {SOUND_CHANNELS.slice(0, 7).map((ch) => {
            const active = Boolean(activeSounds[ch.id]);
            return (
              <div
                key={ch.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-elevated px-4 py-3"
              >
                <button
                  onClick={() => toggleSound(ch.id)}
                  className="flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <span
                    className={cn(
                      "h-2.5 w-2.5 rounded-full",
                      active ? "bg-emerald-400" : "bg-text-tertiary/40"
                    )}
                  />
                  <span className="text-xs font-medium text-text-primary">{ch.name}</span>
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volumes[ch.id] ?? 0.5}
                  onChange={(e) => setSoundVolume(ch.id, Number(e.target.value))}
                  aria-label={`${ch.name} volume`}
                  className="w-28 accent-white cursor-pointer"
                />
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between pt-2 border-t border-border-subtle">
          <Button variant="ghost" size="sm" onClick={stopAllSounds}>
            Stop All Sounds
          </Button>
          <Button size="sm" onClick={() => setSoundDrawerOpen(false)}>
            Done
          </Button>
        </div>
      </Modal>

      {/* Custom Timer Modal */}
      <Modal
        open={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        title="Custom Timer"
        subtitle="Set bespoke focus and break durations."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setMode("custom", customFocusInput, customBreakInput);
            setCustomModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary">
                Focus (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={240}
                value={customFocusInput}
                onChange={(e) => setCustomFocusInput(Number(e.target.value))}
                className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-3.5 py-2.5 text-sm text-text-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary">
                Break (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={customBreakInput}
                onChange={(e) => setCustomBreakInput(Number(e.target.value))}
                className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-3.5 py-2.5 text-sm text-text-primary"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setCustomModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Apply Custom Timer
            </Button>
          </div>
        </form>
      </Modal>

      {/* Log Distraction Modal */}
      <Modal
        open={distractionModalOpen}
        onClose={() => setDistractionModalOpen(false)}
        title="Log Distraction"
        subtitle="Awareness helps you understand what breaks your flow."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            recordDistractionInSession(distractionReason, distractionNotes.trim());
            setDistractionNotes("");
            setDistractionModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-2">
            {DISTRACTION_REASONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setDistractionReason(r.id)}
                className={cn(
                  "rounded-2xl border px-3.5 py-2.5 text-left text-xs cursor-pointer",
                  distractionReason === r.id
                    ? "border-border-strong bg-elevated font-medium text-text-primary"
                    : "border-border-subtle text-text-secondary"
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={distractionNotes}
            onChange={(e) => setDistractionNotes(e.target.value)}
            placeholder="Optional note..."
            className="w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setDistractionModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Record & Refocus</Button>
          </div>
        </form>
      </Modal>

      <QuickCaptureDrawer open={quickCaptureOpen} onClose={() => setQuickCaptureOpen(false)} />
    </div>
  );
}
