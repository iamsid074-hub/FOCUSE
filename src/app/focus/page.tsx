"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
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
  Smartphone,
  Sparkles,
  Square,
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
import { LiquidMenu } from "@/components/ui/LiquidMenu";
import { Button, Modal } from "@/components/ui/primitives";
import { SOUND_CHANNELS } from "@/lib/audio/sounds-catalog";
import { cn } from "@/lib/cn";
import { formatClockTime, formatDurationSeconds } from "@/lib/format";
import type { FocusEnvironmentId, TimerMode } from "@/lib/types";

const TIMER_MODES: Array<{ id: TimerMode; label: string; hint: string }> = [
  { id: "countdown", label: "Countdown", hint: "30m" },
  { id: "stopwatch", label: "Stopwatch", hint: "Open" },
  { id: "custom", label: "Custom", hint: "Configurable" },
];

export default function FocusRoomPage() {
  const { workspace, updateSettings } = useAppData();
  const {
    timer,
    displaySeconds,
    progressRatio,
    setMode,
    start,
    pause,
    resume,
    reset,
    addMinutes,
    skipSession,
    endSessionEarly,
  } = useTimer();
  const { activeSounds, volumes, toggleSound, setSoundVolume, stopAllSounds, isAnyPlaying } =
    useSound();

  const containerRef = useRef<HTMLDivElement>(null);
  const [deepFocus, setDeepFocus] = useState(false);
  const [landscapeMode, setLandscapeMode] = useState(false);
  const [isPortraitViewport, setIsPortraitViewport] = useState(false);
  const [hideControls, setHideControls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [soundDrawerOpen, setSoundDrawerOpen] = useState(false);
  const [envMenuOpen, setEnvMenuOpen] = useState(false);
  const [editingMinutes, setEditingMinutes] = useState(false);
  const [minutesDraft, setMinutesDraft] = useState("30");
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);

  const [customFocusInput, setCustomFocusInput] = useState(timer.customFocusMinutes);
  const [customBreakInput, setCustomBreakInput] = useState(timer.customBreakMinutes);
  const [customFocusDraft, setCustomFocusDraft] = useState(String(timer.customFocusMinutes));
  const [customBreakDraft, setCustomBreakDraft] = useState(String(timer.customBreakMinutes));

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

  useEffect(() => {
    const checkOrientation = () => {
      setIsPortraitViewport(window.innerHeight > window.innerWidth);
    };
    const t = window.setTimeout(checkOrientation, 0);
    window.addEventListener("resize", checkOrientation);
    window.addEventListener("orientationchange", checkOrientation);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", checkOrientation);
      window.removeEventListener("orientationchange", checkOrientation);
    };
  }, []);

  const toggleLandscapeMode = useCallback(async () => {
    const next = !landscapeMode;
    setLandscapeMode(next);
    try {
      const orientation = screen.orientation as unknown as {
        lock?: (o: string) => Promise<void>;
        unlock?: () => void;
      };
      if (next) {
        if (document.fullscreenElement == null && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen().catch(() => {});
        }
        await orientation?.lock?.("landscape").catch(() => {});
      } else {
        orientation?.unlock?.();
        if (document.fullscreenElement) {
          await document.exitFullscreen().catch(() => {});
        }
      }
    } catch {
      // Orientation lock not supported on iOS Safari — CSS rotated standby layout handles it cleanly
    }
  }, [landscapeMode]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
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
        setLandscapeMode(false);
        setHideControls(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [timer.status, start, pause, resume, reset, toggleFullscreen]);

  const textMain = isLightEnv ? "text-zinc-900" : "text-zinc-100";
  const textSub = isLightEnv ? "text-zinc-600" : "text-zinc-400";
  const panelBg = isLightEnv
    ? "bg-black/[0.05] border-black/10 text-zinc-900"
    : "bg-white/[0.06] border-white/10 text-zinc-100";

  const forceRotateToLandscape = landscapeMode && isPortraitViewport;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex flex-col justify-between overflow-hidden transition-all duration-300",
        forceRotateToLandscape
          ? "fixed top-1/2 left-1/2 z-50 h-[100dvw] w-[100dvh] -translate-x-1/2 -translate-y-1/2 rotate-90 p-5"
          : landscapeMode || deepFocus || isFullscreen
          ? "fixed inset-0 z-50 min-h-screen p-4 sm:p-8 md:p-10"
          : "min-h-[calc(100vh-11rem)] md:min-h-[calc(100vh-8.5rem)] [@media(orientation:landscape)_and_(max-height:540px)]:min-h-[calc(100dvh-4.25rem)] rounded-[32px] border border-border-subtle p-4 sm:p-6 md:p-8 [@media(orientation:landscape)_and_(max-height:540px)]:p-3.5"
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
          {now ? (
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-medium tabular-nums backdrop-blur-xl",
                panelBg
              )}
            >
              {formatClockTime(now, workspace.settings.timeFormat)}
            </span>
          ) : null}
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

        {/* Desktop Capsule Actions */}
        <div
          className={cn(
            "hidden sm:inline-flex items-center gap-0.5 rounded-full border p-1 backdrop-blur-xl",
            panelBg
          )}
        >
          <button
            onClick={() => setQuickCaptureOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition hover:bg-white/10 active:scale-[0.97] cursor-pointer"
            title="Quick Capture Note (N)"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Capture</span>
          </button>

          <button
            onClick={() => setSoundDrawerOpen((p) => !p)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition hover:bg-white/10 active:scale-[0.97] cursor-pointer"
            title="Ambient Sound Controls"
          >
            {isAnyPlaying ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{isAnyPlaying ? "Audio On" : "Sounds"}</span>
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
            onClick={() => void toggleLandscapeMode()}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-full transition active:scale-[0.97] cursor-pointer",
              landscapeMode
                ? isLightEnv
                  ? "bg-zinc-900 text-white"
                  : "bg-white text-zinc-950"
                : "hover:bg-white/10"
            )}
            aria-label="Toggle landscape mode"
            title="Landscape Standby Mode"
          >
            <Smartphone className="h-3.5 w-3.5 rotate-90" />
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

        {/* Mobile 3-line Options Menu (replaces multi-button bar clutter) */}
        <div className="flex sm:hidden items-center gap-2">
          {landscapeMode ? (
            <button
              onClick={() => void toggleLandscapeMode()}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium backdrop-blur-xl cursor-pointer",
                panelBg
              )}
            >
              Exit Landscape
            </button>
          ) : (
            <>
              {isFullscreen ? (
                <button
                  onClick={() => void toggleFullscreen()}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium backdrop-blur-xl cursor-pointer",
                    panelBg
                  )}
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                  Exit
                </button>
              ) : null}
              <LiquidMenu
                ariaLabel="Focus room options"
                triggerClassName={cn("backdrop-blur-xl", panelBg)}
                items={[
                {
                  id: "landscape",
                  label: "Landscape Mode",
                  icon: <Smartphone className="h-3.5 w-3.5 rotate-90" />,
                  active: landscapeMode,
                  onClick: () => void toggleLandscapeMode(),
                },
                {
                  id: "deep-focus",
                  label: deepFocus ? "Exit Deep Focus" : "Deep Focus Mode",
                  icon: <Eye className="h-3.5 w-3.5" />,
                  active: deepFocus,
                  onClick: () => setDeepFocus((p) => !p),
                },
                {
                  id: "sounds",
                  label: isAnyPlaying ? "Room Sounds (On)" : "Room Sounds",
                  icon: isAnyPlaying ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />,
                  onClick: () => setSoundDrawerOpen((p) => !p),
                },
                {
                  id: "capture",
                  label: "Quick Capture Note",
                  icon: <Zap className="h-3.5 w-3.5" />,
                  onClick: () => setQuickCaptureOpen(true),
                },
                {
                  id: "hide",
                  label: "Hide Controls",
                  icon: <EyeOff className="h-3.5 w-3.5" />,
                  onClick: () => setHideControls(true),
                },
                {
                  id: "fullscreen",
                  label: isFullscreen ? "Exit Fullscreen" : "Fullscreen",
                  icon: isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />,
                  onClick: () => void toggleFullscreen(),
                },
              ]}
            />
            </>
          )}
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
      <div
        className={cn(
          "relative z-10 mx-auto my-auto flex w-full max-w-2xl flex-col items-center text-center",
          landscapeMode
            ? "py-2"
            : "py-6 sm:py-8 [@media(orientation:landscape)_and_(max-height:540px)]:py-1.5"
        )}
      >
        {/* Mode Switcher (Hidden in Deep Focus or Landscape Standby) */}
        {!deepFocus && !landscapeMode && !hideControls ? (
          <div className="mb-6 [@media(orientation:landscape)_and_(max-height:540px)]:mb-2.5 flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-white/10 bg-black/25 p-1.5 backdrop-blur-xl">
            {TIMER_MODES.map((m) => {
              const isActive =
                m.id === "countdown"
                  ? timer.mode !== "stopwatch" && timer.mode !== "custom"
                  : timer.mode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setEditingMinutes(false);
                    if (m.id === "custom") {
                      setMode("custom", customFocusInput, customBreakInput);
                    } else {
                      setMode(m.id);
                    }
                  }}
                  disabled={timer.status === "running"}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition active:scale-[0.97] cursor-pointer disabled:opacity-50",
                    isActive
                      ? isLightEnv
                        ? "bg-zinc-900 text-white shadow-sm"
                        : "bg-white text-zinc-950 shadow-sm"
                      : cn(textSub, "hover:opacity-85")
                  )}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Large Apple-style Bold Precision Countdown / Stopwatch (click digits when idle to edit inline) */}
        {editingMinutes && timer.status === "idle" && timer.mode !== "stopwatch" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Math.max(1, Math.min(240, Number(minutesDraft) || customFocusInput));
              setCustomFocusInput(parsed);
              setCustomFocusDraft(String(parsed));
              setMode("custom", parsed, customBreakInput);
              setEditingMinutes(false);
            }}
            className="flex items-baseline justify-center gap-2"
          >
            <input
              type="number"
              min={1}
              max={240}
              autoFocus
              value={minutesDraft}
              onChange={(e) => setMinutesDraft(e.target.value)}
              onBlur={() => {
                const parsed = Math.max(1, Math.min(240, Number(minutesDraft) || customFocusInput));
                setCustomFocusInput(parsed);
                setCustomFocusDraft(String(parsed));
                setMode("custom", parsed, customBreakInput);
                setEditingMinutes(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setEditingMinutes(false);
                }
              }}
              aria-label="Edit focus minutes"
              className={cn(
                "w-44 sm:w-56 bg-transparent text-center font-sans text-[4.5rem] leading-none font-bold tracking-[-0.04em] tabular-nums sm:text-[6.75rem] md:text-[8.25rem] border-b-2 border-white/30 focus:outline-none",
                textMain
              )}
            />
            <span className={cn("text-lg font-medium", textSub)}>min</span>
          </form>
        ) : (
          <button
            type="button"
            disabled={timer.status !== "idle" || timer.mode === "stopwatch"}
            onClick={() => {
              const currentMins = Math.max(1, Math.round(displaySeconds / 60));
              setMinutesDraft(String(currentMins));
              setEditingMinutes(true);
            }}
            title={
              timer.status === "idle" && timer.mode !== "stopwatch"
                ? "Click to edit minutes inline"
                : undefined
            }
            className={cn(
              "font-sans text-[4.5rem] leading-none font-bold tracking-[-0.04em] tabular-nums sm:text-[6.75rem] md:text-[8.25rem] [@media(orientation:landscape)_and_(max-height:540px)]:text-[3.75rem] transition-opacity",
              landscapeMode && "text-[5.5rem] sm:text-[7.5rem]",
              timer.status === "idle" && timer.mode !== "stopwatch"
                ? "cursor-pointer hover:opacity-85"
                : "cursor-default",
              textMain
            )}
          >
            {formatDurationSeconds(displaySeconds)}
          </button>
        )}

        {/* Inline Custom Duration Controls (no popup modal) */}
        {timer.mode === "custom" && timer.status === "idle" && !deepFocus && !hideControls ? (
          <div
            className={cn(
              "mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border px-4 py-1.5 text-xs backdrop-blur-xl",
              panelBg
            )}
          >
            <label className="inline-flex items-center gap-1.5">
              <span className={textSub}>Focus</span>
              <input
                type="number"
                min={1}
                max={240}
                value={customFocusDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setCustomFocusDraft(raw);
                  const n = Number(raw);
                  if (raw.trim() !== "" && Number.isFinite(n) && n >= 1) {
                    const clamped = Math.min(240, Math.round(n));
                    setCustomFocusInput(clamped);
                    setMode("custom", clamped, customBreakInput);
                  }
                }}
                onBlur={() => {
                  const clamped = Math.max(1, Math.min(240, Number(customFocusDraft) || customFocusInput));
                  setCustomFocusInput(clamped);
                  setCustomFocusDraft(String(clamped));
                  setMode("custom", clamped, customBreakInput);
                }}
                aria-label="Custom focus minutes"
                className="w-12 rounded-full bg-white/10 px-2 py-0.5 text-center font-semibold tabular-nums focus:outline-none"
              />
              <span className={textSub}>m</span>
            </label>
            <span className="opacity-25">|</span>
            <label className="inline-flex items-center gap-1.5">
              <span className={textSub}>Break</span>
              <input
                type="number"
                min={1}
                max={60}
                value={customBreakDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setCustomBreakDraft(raw);
                  const n = Number(raw);
                  if (raw.trim() !== "" && Number.isFinite(n) && n >= 1) {
                    const clamped = Math.min(60, Math.round(n));
                    setCustomBreakInput(clamped);
                    setMode("custom", customFocusInput, clamped);
                  }
                }}
                onBlur={() => {
                  const clamped = Math.max(1, Math.min(60, Number(customBreakDraft) || customBreakInput));
                  setCustomBreakInput(clamped);
                  setCustomBreakDraft(String(clamped));
                  setMode("custom", customFocusInput, clamped);
                }}
                aria-label="Custom break minutes"
                className="w-12 rounded-full bg-white/10 px-2 py-0.5 text-center font-semibold tabular-nums focus:outline-none"
              />
              <span className={textSub}>m</span>
            </label>
          </div>
        ) : null}

        {/* Minimal Session Progress Bar */}
        {timer.mode !== "stopwatch" ? (
          <div className="mt-6 [@media(orientation:landscape)_and_(max-height:540px)]:mt-3 w-full max-w-[260px] sm:max-w-sm">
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
          </div>
        ) : null}

        {/* Primary Timer Controls */}
        <div
          className={cn(
            "mt-7 sm:mt-8 [@media(orientation:landscape)_and_(max-height:540px)]:mt-3 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 transition-opacity duration-300",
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
        </div>
      </div>

      {/* Bottom Clean Atmosphere Selector */}
      <div
        className={cn(
          "relative z-20 flex items-center justify-start transition-opacity duration-300",
          deepFocus || landscapeMode || hideControls
            ? "opacity-0 pointer-events-none"
            : "opacity-100"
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

          <AnimatePresence>
            {envMenuOpen ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 6 }}
                transition={{ type: "spring", stiffness: 460, damping: 30, mass: 0.78 }}
                style={{ transformOrigin: "bottom left" }}
                className={cn(
                  "liquid-glass absolute bottom-12 left-0 z-30 w-64 rounded-[24px] p-2",
                  isLightEnv ? "text-zinc-900" : "text-zinc-100"
                )}
              >
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider opacity-55">
                  Atmosphere
                </p>
                <div className="space-y-1">
                  {FOCUS_ENVIRONMENTS.map((env) => {
                    const active = envId === env.id;
                    return (
                      <button
                        key={env.id}
                        type="button"
                        onClick={() => {
                          updateSettings({ defaultEnvironment: env.id });
                          setEnvMenuOpen(false);
                        }}
                        className={cn(
                          "relative flex w-full items-center gap-2.5 rounded-full p-1.5 pr-3 text-left text-xs font-medium transition cursor-pointer",
                          active
                            ? isLightEnv
                              ? "text-white"
                              : "text-zinc-950"
                            : isLightEnv
                            ? "hover:bg-black/5"
                            : "hover:bg-white/10"
                        )}
                      >
                        {active ? (
                          <motion.span
                            layoutId="liquid-env-active"
                            transition={{ type: "spring", stiffness: 500, damping: 34 }}
                            className={cn(
                              "absolute inset-0 rounded-full shadow-sm",
                              isLightEnv ? "bg-zinc-900" : "bg-white"
                            )}
                          />
                        ) : null}
                        <span
                          className={cn(
                            "relative z-10 h-6 w-6 shrink-0 overflow-hidden rounded-full border border-white/15",
                            env.swatchClass
                          )}
                        >
                          {env.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={env.imageUrl} alt="" className="h-full w-full object-cover" />
                          ) : null}
                        </span>
                        <span className="relative z-10 truncate">{env.name}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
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

      <QuickCaptureDrawer open={quickCaptureOpen} onClose={() => setQuickCaptureOpen(false)} />
    </div>
  );
}
