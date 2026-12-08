"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Check,
  CheckSquare,
  ChevronDown,
  Home,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  ShieldAlert,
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
import { AnimatedNumericText } from "@/components/ui/AnimatedNumericText";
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

const AUTO_HIDE_DELAY_MS = 4000;

export default function FocusRoomPage() {
  const router = useRouter();
  const { workspace, updateSettings, createTask } = useAppData();
  const {
    timer,
    displaySeconds,
    progressRatio,
    setMode,
    setCustomDurationSeconds,
    setTaskId,
    start,
    pause,
    resume,
    reset,
    endSessionEarly,
  } = useTimer();
  const { activeSounds, volumes, toggleSound, setSoundVolume, stopAllSounds, isAnyPlaying } =
    useSound();

  const containerRef = useRef<HTMLDivElement>(null);
  const autoHideRef = useRef<number | null>(null);
  const exitTimeoutRef = useRef<number | null>(null);
  const hoursInputRef = useRef<HTMLInputElement>(null);
  const minutesInputRef = useRef<HTMLInputElement>(null);
  const secondsInputRef = useRef<HTMLInputElement>(null);
  const draftsRef = useRef<{ hours: string; minutes: string; seconds: string }>({
    hours: "00",
    minutes: "30",
    seconds: "00",
  });
  const focusedPrevRef = useRef<{
    id: "hours" | "minutes" | "seconds";
    prev: string;
    edited: boolean;
  } | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const [landscapeMode, setLandscapeMode] = useState(false);
  const [exitingToHome, setExitingToHome] = useState(false);
  const [isPortraitViewport, setIsPortraitViewport] = useState(false);
  const [controlsRevealed, setControlsRevealed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [soundDrawerOpen, setSoundDrawerOpen] = useState(false);
  const [envMenuOpen, setEnvMenuOpen] = useState(false);
  const [editingDuration, setEditingDuration] = useState(false);
  const [hoursDraft, setHoursDraft] = useState("00");
  const [minutesDraft, setMinutesDraft] = useState("30");
  const [secondsDraft, setSecondsDraft] = useState("00");
  const [activeSegmentPlaceholder, setActiveSegmentPlaceholder] = useState<{
    id: "hours" | "minutes" | "seconds";
    value: string;
  } | null>(null);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [taskPickerOpen, setTaskPickerOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");

  const envId: FocusEnvironmentId = workspace.settings.defaultEnvironment ?? "minimal-black";
  const envMeta = FOCUS_ENVIRONMENTS.find((e) => e.id === envId) ?? FOCUS_ENVIRONMENTS[0];
  const isLightEnv = envMeta.isLight;

  const linkedTask = workspace.tasks.find((t) => t.id === timer.taskId) ?? null;
  const openTasks = workspace.tasks.filter((t) => t.status !== "completed");

  const overlayOpen = soundDrawerOpen || envMenuOpen || quickCaptureOpen || taskPickerOpen;
  const isRunning = timer.status === "running";
  const autoHideEnabled = workspace.settings.deepFocusHideUi;
  const controlsVisible = !isRunning || !autoHideEnabled || controlsRevealed || overlayOpen;

  const clearAutoHide = useCallback(() => {
    if (autoHideRef.current !== null) {
      window.clearTimeout(autoHideRef.current);
      autoHideRef.current = null;
    }
  }, []);

  const revealControlsTemporarily = useCallback(() => {
    clearAutoHide();
    setControlsRevealed(true);
    autoHideRef.current = window.setTimeout(() => {
      setControlsRevealed(false);
      autoHideRef.current = null;
    }, AUTO_HIDE_DELAY_MS);
  }, [clearAutoHide]);

  // Keep auto-hide paused while an overlay (Sounds / Atmosphere / Quick Capture) is open
  useEffect(() => {
    if (!isRunning) {
      clearAutoHide();
      return;
    }
    if (overlayOpen) {
      clearAutoHide();
      return;
    }
    if (controlsRevealed && autoHideRef.current === null) {
      autoHideRef.current = window.setTimeout(() => {
        setControlsRevealed(false);
        autoHideRef.current = null;
      }, AUTO_HIDE_DELAY_MS);
    }
    return () => clearAutoHide();
  }, [isRunning, overlayOpen, controlsRevealed, clearAutoHide]);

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

  const handleBackHome = useCallback(() => {
    if (exitingToHome) return;
    setEnvMenuOpen(false);
    setExitingToHome(true);

    const navigateHome = async () => {
      setLandscapeMode(false);
      try {
        const orientation = screen.orientation as unknown as { unlock?: () => void };
        orientation?.unlock?.();
        if (document.fullscreenElement) {
          await document.exitFullscreen().catch(() => {});
        }
      } catch {
        // Ignore fullscreen/orientation cleanup errors
      }
      router.push("/");
    };

    if (prefersReducedMotion) {
      void navigateHome();
      return;
    }

    exitTimeoutRef.current = window.setTimeout(() => {
      void navigateHome();
    }, 260);
  }, [exitingToHome, prefersReducedMotion, router]);

  useEffect(() => {
    router.prefetch("/");
    return () => {
      if (exitTimeoutRef.current !== null) {
        window.clearTimeout(exitTimeoutRef.current);
      }
    };
  }, [router]);

  const setSegmentDraft = useCallback(
    (id: "hours" | "minutes" | "seconds", val: string) => {
      draftsRef.current[id] = val;
      if (id === "hours") setHoursDraft(val);
      else if (id === "minutes") setMinutesDraft(val);
      else setSecondsDraft(val);
    },
    []
  );

  const resolveSegmentNumber = useCallback((id: "hours" | "minutes" | "seconds", max: number) => {
    const raw =
      draftsRef.current[id] === "" &&
      focusedPrevRef.current?.id === id &&
      !focusedPrevRef.current.edited
        ? focusedPrevRef.current.prev
        : draftsRef.current[id];
    return Math.max(0, Math.min(max, Number(raw) || 0));
  }, []);

  const commitInlineDuration = useCallback(() => {
    const h = resolveSegmentNumber("hours", 23);
    const m = resolveSegmentNumber("minutes", 59);
    const s = resolveSegmentNumber("seconds", 59);
    focusedPrevRef.current = null;
    setActiveSegmentPlaceholder(null);
    const totalSec = h * 3600 + m * 60 + s;
    if (totalSec > 0) {
      setCustomDurationSeconds(totalSec);
    }
    setEditingDuration(false);
  }, [resolveSegmentNumber, setCustomDurationSeconds]);

  const openDurationEditor = useCallback(
    (focusField: "hours" | "minutes" | "seconds" = "minutes") => {
      const safe = Math.max(0, Math.floor(displaySeconds));
      const h = String(Math.floor(safe / 3600)).padStart(2, "0");
      const m = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
      const s = String(safe % 60).padStart(2, "0");
      focusedPrevRef.current = null;
      setSegmentDraft("hours", h);
      setSegmentDraft("minutes", m);
      setSegmentDraft("seconds", s);
      setEditingDuration(true);
      window.requestAnimationFrame(() => {
        const target =
          focusField === "hours"
            ? hoursInputRef.current
            : focusField === "seconds"
            ? secondsInputRef.current
            : minutesInputRef.current;
        target?.focus();
      });
    },
    [displaySeconds, setSegmentDraft]
  );

  const handleStart = useCallback(() => {
    if (editingDuration) {
      commitInlineDuration();
    }
    clearAutoHide();
    setControlsRevealed(false);
    setEnvMenuOpen(false);
    start();
  }, [clearAutoHide, commitInlineDuration, editingDuration, start]);

  const handleResume = useCallback(() => {
    clearAutoHide();
    setControlsRevealed(false);
    setEnvMenuOpen(false);
    resume();
  }, [clearAutoHide, resume]);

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
        if (timer.status === "idle") handleStart();
        else if (timer.status === "running") pause();
        else handleResume();
      } else if (e.key.toLowerCase() === "r" && timer.status !== "running") {
        reset();
      } else if (e.key.toLowerCase() === "f") {
        void toggleFullscreen();
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        setQuickCaptureOpen(true);
      } else if (e.key === "Escape") {
        setLandscapeMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [timer.status, handleStart, pause, handleResume, reset, toggleFullscreen]);

  const textMain = isLightEnv ? "text-zinc-900" : "text-zinc-100";
  const textSub = isLightEnv ? "text-zinc-600" : "text-zinc-400";
  const panelBg = isLightEnv
    ? "bg-black/[0.05] border-black/10 text-zinc-900"
    : "bg-white/[0.06] border-white/10 text-zinc-100";

  const forceRotateToLandscape = landscapeMode && isPortraitViewport;
  const controlsTransition = controlsVisible
    ? { duration: 0.48, ease: [0.22, 1, 0.36, 1] as const }
    : { duration: 2, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div
      ref={containerRef}
      onPointerDown={() => {
        if (isRunning && controlsRevealed) {
          revealControlsTemporarily();
        }
      }}
      className={cn(
        "relative flex flex-col items-center justify-center overflow-hidden transition-[opacity,filter] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        exitingToHome && "opacity-0 blur-[6px] pointer-events-none",
        forceRotateToLandscape
          ? "fixed top-1/2 left-1/2 z-50 h-[100dvw] w-[100dvh] -translate-x-1/2 -translate-y-1/2 rotate-90 p-4"
          : landscapeMode || isFullscreen
          ? "fixed inset-0 z-50 min-h-screen p-4 sm:p-8 md:p-10"
          : "min-h-[calc(100dvh-1.5rem)] md:min-h-[calc(100vh-8.5rem)] [@media(orientation:landscape)_and_(max-height:540px)]:min-h-[calc(100dvh-1.5rem)] md:[@media(orientation:landscape)_and_(max-height:540px)]:min-h-[calc(100dvh-4.25rem)] rounded-[32px] border border-border-subtle p-4 sm:p-6 md:p-8 [@media(orientation:landscape)_and_(max-height:540px)]:p-3"
      )}
    >
      <FocusEnvironmentBackdrop
        environment={envId}
        brightness={workspace.settings.environmentBrightness ?? 100}
      />

      {/* Top HUD Bar (pinned top so center timer stays mathematically centered) */}
      <motion.div
        initial={false}
        animate={{
          opacity: controlsVisible ? 1 : 0,
          y: controlsVisible ? 0 : -8,
          filter: controlsVisible ? "blur(0px)" : "blur(4px)",
        }}
        transition={controlsTransition}
        className={cn(
          "absolute top-4 inset-x-4 sm:top-6 sm:inset-x-8 z-20 flex flex-wrap items-center justify-between gap-2 will-change-transform",
          landscapeMode && "top-3 inset-x-4 sm:top-4 sm:inset-x-6",
          "[@media(orientation:landscape)_and_(max-height:540px)]:top-2.5 [@media(orientation:landscape)_and_(max-height:540px)]:inset-x-4",
          !controlsVisible && "pointer-events-none"
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          {now ? (
            <span
              className={cn(
                "inline-flex items-center rounded-full border font-medium tabular-nums backdrop-blur-xl",
                landscapeMode
                  ? "px-2.5 py-1 text-[11px]"
                  : "px-3.5 py-1.5 text-xs [@media(orientation:landscape)_and_(max-height:540px)]:px-2.5 [@media(orientation:landscape)_and_(max-height:540px)]:py-1 [@media(orientation:landscape)_and_(max-height:540px)]:text-[11px]",
                panelBg
              )}
            >
              {formatClockTime(now, workspace.settings.timeFormat)}
            </span>
          ) : null}

          {/* Clean Atmosphere Selector Pill (Top-Left beside clock) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setEnvMenuOpen((p) => !p)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border font-medium backdrop-blur-xl transition hover:opacity-85 active:scale-[0.97] cursor-pointer",
                landscapeMode
                  ? "h-7 px-2.5 text-[11px]"
                  : "h-8 px-3 text-xs [@media(orientation:landscape)_and_(max-height:540px)]:h-7 [@media(orientation:landscape)_and_(max-height:540px)]:px-2.5 [@media(orientation:landscape)_and_(max-height:540px)]:text-[11px]",
                panelBg
              )}
            >
              <Sparkles className="h-3.5 w-3.5 opacity-75 shrink-0" />
              <span className="max-w-[110px] sm:max-w-none truncate">{envMeta.name}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-60 shrink-0" />
            </button>

            <AnimatePresence>
              {envMenuOpen ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: -6 }}
                  transition={{ type: "spring", stiffness: 460, damping: 30, mass: 0.78 }}
                  style={{ transformOrigin: "top left" }}
                  className={cn(
                    "liquid-glass absolute top-11 left-0 z-30 w-64 rounded-[24px] p-2",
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

          {workspace.settings.focusRemindersEnabled &&
          workspace.settings.distractionDomains.length > 0 &&
          isRunning ? (
            <span
              className={cn(
                "hidden md:inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] backdrop-blur-xl",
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
            "hidden sm:inline-flex items-center gap-0.5 rounded-full border p-1 backdrop-blur-xl origin-top-right transition-transform",
            landscapeMode && "scale-90",
            "[@media(orientation:landscape)_and_(max-height:540px)]:scale-90",
            panelBg
          )}
        >
          <button
            onClick={() => setTaskPickerOpen(true)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition hover:bg-white/10 active:scale-[0.97] cursor-pointer",
              linkedTask && (isLightEnv ? "bg-black/10" : "bg-white/12")
            )}
            title={linkedTask ? `Linked: ${linkedTask.title}` : "Link a task to this session"}
          >
            <CheckSquare className="h-3.5 w-3.5 shrink-0" />
            <span className="max-w-[110px] truncate">{linkedTask ? linkedTask.title : "Task"}</span>
          </button>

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
            onClick={() => void toggleFullscreen()}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/10 active:scale-[0.97] cursor-pointer"
            aria-label="Toggle fullscreen"
            title="Fullscreen (F)"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Mobile 3-line Options Menu (works in portrait, fullscreen, and rotated landscape!) */}
        <div className="flex sm:hidden items-center gap-2">
          <LiquidMenu
            inline={forceRotateToLandscape}
            ariaLabel="Focus room options"
            triggerClassName={cn(
              "backdrop-blur-xl",
              landscapeMode && "h-8 w-8",
              "[@media(orientation:landscape)_and_(max-height:540px)]:h-8 [@media(orientation:landscape)_and_(max-height:540px)]:w-8",
              panelBg
            )}
            items={[
              {
                id: "task",
                label: linkedTask ? `Task: ${linkedTask.title}` : "Link Task",
                icon: <CheckSquare className="h-3.5 w-3.5" />,
                active: Boolean(linkedTask),
                onClick: () => setTaskPickerOpen(true),
              },
              {
                id: "landscape",
                label: landscapeMode ? "Exit Landscape Mode" : "Landscape Mode",
                icon: <Smartphone className="h-3.5 w-3.5 rotate-90" />,
                active: landscapeMode,
                onClick: () => void toggleLandscapeMode(),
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
                id: "fullscreen",
                label: isFullscreen ? "Exit Fullscreen" : "Fullscreen",
                icon: isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />,
                onClick: () => void toggleFullscreen(),
              },
              {
                id: "home",
                label: "Back to Home",
                icon: <Home className="h-3.5 w-3.5" />,
                detached: true,
                onClick: () => handleBackHome(),
              },
            ]}
          />
        </div>
      </motion.div>

      {/* Center Timer Stage (mathematically centered in viewport) */}
      <div
        className={cn(
          "relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center justify-center text-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          exitingToHome && "scale-[0.96]",
          landscapeMode
            ? "py-0"
            : "py-2 [@media(orientation:landscape)_and_(max-height:540px)]:py-0"
        )}
      >
        {/* Mode Switcher (Visible only when idle and not in landscape standby) */}
        {timer.status === "idle" && !landscapeMode ? (
          <div className="mb-5 [@media(orientation:landscape)_and_(max-height:540px)]:mb-2 [@media(orientation:landscape)_and_(max-height:540px)]:scale-90 flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-white/10 bg-black/25 p-1.5 backdrop-blur-xl">
            {TIMER_MODES.map((m) => {
              const isActive =
                m.id === "countdown"
                  ? timer.mode !== "stopwatch" && timer.mode !== "custom"
                  : timer.mode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    if (m.id === "custom") {
                      setMode("custom");
                      openDurationEditor("minutes");
                    } else {
                      setEditingDuration(false);
                      setMode(m.id);
                    }
                  }}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition active:scale-[0.97] cursor-pointer",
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

        {/* Large Apple-style Bold Precision Countdown / Stopwatch */}
        {(() => {
          const isHourLayout = editingDuration || displaySeconds >= 3600;
          const timerTypographyClass = cn(
            "font-sans leading-none font-bold tracking-[-0.04em] tabular-nums select-none",
            isHourLayout
              ? "text-[clamp(3.15rem,14.5vw,4.5rem)] sm:text-[clamp(4.5rem,9vw,6.75rem)] md:text-[7.5rem] [@media(orientation:landscape)_and_(max-height:540px)]:text-[clamp(3.25rem,22dvh,7rem)]"
              : "text-[4.5rem] sm:text-[6.75rem] md:text-[8.25rem] [@media(orientation:landscape)_and_(max-height:540px)]:text-[clamp(4.75rem,30dvh,9.5rem)]",
            landscapeMode &&
              (isHourLayout
                ? "text-[clamp(3.5rem,22vmin,9.5rem)] sm:text-[clamp(4.5rem,23vmin,10.5rem)]"
                : "text-[clamp(5.25rem,31vmin,12rem)] sm:text-[clamp(6rem,30vmin,12rem)]"),
            textMain
          );

          if (editingDuration && timer.status === "idle" && timer.mode !== "stopwatch") {
            const segments = [
              {
                id: "hours" as const,
                label: "hr",
                ariaLabel: "Hours",
                value: hoursDraft,
                max: 23,
                ref: hoursInputRef,
                nextRef: minutesInputRef,
                prevRef: null,
              },
              {
                id: "minutes" as const,
                label: "min",
                ariaLabel: "Minutes",
                value: minutesDraft,
                max: 59,
                ref: minutesInputRef,
                nextRef: secondsInputRef,
                prevRef: hoursInputRef,
              },
              {
                id: "seconds" as const,
                label: "sec",
                ariaLabel: "Seconds",
                value: secondsDraft,
                max: 59,
                ref: secondsInputRef,
                nextRef: null,
                prevRef: minutesInputRef,
              },
            ];

            return (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitInlineDuration();
                }}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    commitInlineDuration();
                  }
                }}
                className="inline-flex items-start justify-center"
              >
                {segments.map((seg, idx) => (
                  <React.Fragment key={seg.id}>
                    {idx > 0 ? (
                      <span className={cn(timerTypographyClass, "px-[0.02em] opacity-85")}>:</span>
                    ) : null}
                    <div className="flex flex-col items-center">
                      <input
                        ref={seg.ref}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={seg.value}
                        placeholder={
                          activeSegmentPlaceholder?.id === seg.id
                            ? activeSegmentPlaceholder.value
                            : "00"
                        }
                        aria-label={seg.ariaLabel}
                        onFocus={() => {
                          const prev = draftsRef.current[seg.id] || "00";
                          focusedPrevRef.current = {
                            id: seg.id,
                            prev,
                            edited: false,
                          };
                          setActiveSegmentPlaceholder({ id: seg.id, value: prev });
                          setSegmentDraft(seg.id, "");
                        }}
                        onChange={(e) => {
                          if (focusedPrevRef.current?.id === seg.id) {
                            focusedPrevRef.current.edited = true;
                          }
                          setActiveSegmentPlaceholder(null);
                          const digits = e.target.value.replace(/\D/g, "").slice(-2);
                          if (digits === "") {
                            setSegmentDraft(seg.id, "");
                            return;
                          }
                          if (digits.length === 2) {
                            const num = Math.min(seg.max, Number(digits));
                            setSegmentDraft(seg.id, String(num).padStart(2, "0"));
                          } else {
                            setSegmentDraft(seg.id, digits);
                          }
                        }}
                        onBlur={() => {
                          const num = resolveSegmentNumber(seg.id, seg.max);
                          setSegmentDraft(seg.id, String(num).padStart(2, "0"));
                          setActiveSegmentPlaceholder(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            commitInlineDuration();
                          } else if (e.key === "Escape") {
                            e.preventDefault();
                            setEditingDuration(false);
                          } else if (
                            (e.key === ":" || e.key === "ArrowRight") &&
                            seg.nextRef?.current &&
                            (e.key === ":" ||
                              e.currentTarget.selectionStart === e.currentTarget.value.length)
                          ) {
                            e.preventDefault();
                            seg.nextRef.current.focus();
                          } else if (
                            (e.key === "ArrowLeft" || (e.key === "Backspace" && seg.value === "")) &&
                            seg.prevRef?.current &&
                            (e.key === "Backspace" || e.currentTarget.selectionStart === 0)
                          ) {
                            e.preventDefault();
                            seg.prevRef.current.focus();
                          }
                        }}
                        className={cn(
                          timerTypographyClass,
                          "w-[2.15ch] rounded-2xl bg-transparent text-center opacity-75 transition focus:opacity-100 focus:outline-none placeholder:text-current placeholder:opacity-45",
                          isLightEnv ? "focus:bg-black/10" : "focus:bg-white/10"
                        )}
                      />
                      <span className={cn("mt-1 text-[10px] font-medium uppercase tracking-widest opacity-45", textSub)}>
                        {seg.label}
                      </span>
                    </div>
                  </React.Fragment>
                ))}
              </form>
            );
          }

          return (
            <button
              type="button"
              disabled={timer.status === "paused" && timer.mode === "stopwatch"}
              onClick={() => {
                if (isRunning) {
                  revealControlsTemporarily();
                  return;
                }
                if (timer.status === "idle" && timer.mode !== "stopwatch") {
                  openDurationEditor(displaySeconds >= 3600 ? "hours" : "minutes");
                }
              }}
              title={
                isRunning
                  ? "Tap to show controls"
                  : timer.status === "idle" && timer.mode !== "stopwatch"
                  ? "Tap to edit hours, minutes & seconds"
                  : undefined
              }
              className={cn(
                timerTypographyClass,
                "transition-opacity",
                isRunning || (timer.status === "idle" && timer.mode !== "stopwatch")
                  ? "cursor-pointer hover:opacity-90"
                  : "cursor-default"
              )}
            >
              <AnimatedNumericText
                value={formatDurationSeconds(displaySeconds)}
                direction={timer.mode === "stopwatch" ? "up" : "down"}
              />
            </button>
          );
        })()}

        {/* Minimal Session Progress Bar (2s fade-out on start, smooth glide-in on tap) */}
        {timer.mode !== "stopwatch" ? (
          <motion.div
            initial={false}
            animate={{
              opacity: controlsVisible ? 1 : 0,
              scaleX: controlsVisible ? 1 : 0.94,
            }}
            transition={controlsTransition}
            className={cn(
              "mt-5 [@media(orientation:landscape)_and_(max-height:540px)]:mt-2.5 w-full max-w-[260px] sm:max-w-sm",
              landscapeMode && "mt-3 max-w-[220px] sm:max-w-xs",
              !controlsVisible && "pointer-events-none"
            )}
          >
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
          </motion.div>
        ) : null}

      </div>

      {/* Bottom Primary Controls: Full-length 2-column grid (Start/Pause/Resume Left & End Right) */}
      <motion.div
        initial={false}
        animate={{
          opacity: controlsVisible ? 1 : 0,
          y: controlsVisible ? 0 : 12,
          filter: controlsVisible ? "blur(0px)" : "blur(4px)",
        }}
        transition={controlsTransition}
        className={cn(
          "absolute bottom-4 inset-x-4 sm:bottom-7 sm:inset-x-8 z-20 grid grid-cols-2 gap-3 will-change-transform",
          landscapeMode && "bottom-3.5 inset-x-4 sm:bottom-4 sm:inset-x-6",
          "[@media(orientation:landscape)_and_(max-height:540px)]:bottom-3 [@media(orientation:landscape)_and_(max-height:540px)]:inset-x-4",
          !controlsVisible && "pointer-events-none"
        )}
      >
        {(() => {
          const primaryAction =
            timer.status === "idle"
              ? {
                  label: "Start",
                  onClick: handleStart,
                  icon: <Play className="h-4 w-4 sm:h-[18px] sm:w-[18px] fill-current" />,
                }
              : timer.status === "running"
              ? {
                  label: "Pause",
                  onClick: pause,
                  icon: <Pause className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />,
                }
              : {
                  label: "Resume",
                  onClick: handleResume,
                  icon: <Play className="h-4 w-4 sm:h-[18px] sm:w-[18px] fill-current" />,
                };
          return (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className={cn(
                "inline-flex w-full items-center justify-center gap-2.5 rounded-full font-semibold shadow-lg transition active:scale-[0.98] cursor-pointer",
                landscapeMode
                  ? "h-12 px-5 text-sm"
                  : "h-14 sm:h-15 px-6 text-[15px] sm:text-base [@media(orientation:landscape)_and_(max-height:540px)]:h-11 [@media(orientation:landscape)_and_(max-height:540px)]:px-4 [@media(orientation:landscape)_and_(max-height:540px)]:text-sm",
                isLightEnv ? "bg-zinc-900 text-white" : "bg-white text-zinc-950"
              )}
            >
              {primaryAction.icon}
              {primaryAction.label}
            </button>
          );
        })()}

        <button
          type="button"
          disabled={timer.status === "idle"}
          onClick={endSessionEarly}
          className={cn(
            "inline-flex w-full items-center justify-center gap-2.5 rounded-full border font-semibold backdrop-blur-xl transition",
            landscapeMode
              ? "h-12 px-5 text-sm"
              : "h-14 sm:h-15 px-6 text-[15px] sm:text-base [@media(orientation:landscape)_and_(max-height:540px)]:h-11 [@media(orientation:landscape)_and_(max-height:540px)]:px-4 [@media(orientation:landscape)_and_(max-height:540px)]:text-sm",
            timer.status === "idle"
              ? "opacity-40 cursor-not-allowed"
              : "active:scale-[0.98] cursor-pointer hover:opacity-90",
            panelBg
          )}
          title="End session"
        >
          <Square className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
          End
        </button>
      </motion.div>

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

      <Modal
        open={taskPickerOpen}
        onClose={() => setTaskPickerOpen(false)}
        title="Link Task"
        subtitle="Track this session's minutes directly toward a study task."
      >
        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = newTaskTitle.trim();
              if (!clean) return;
              const created = createTask({ title: clean, estimatedMinutes: 25 });
              setTaskId(created.id);
              setNewTaskTitle("");
              setTaskPickerOpen(false);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Quick add & link task..."
              className="flex-1 rounded-full border border-border-subtle bg-elevated px-4 py-2 text-xs text-text-primary placeholder:text-text-tertiary focus:border-border-strong focus:outline-none"
            />
            <Button type="submit" size="sm" disabled={!newTaskTitle.trim()}>
              Add
            </Button>
          </form>

          <div className="max-h-[50vh] space-y-1.5 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => {
                setTaskId(null);
                setTaskPickerOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-xs font-medium transition cursor-pointer",
                !timer.taskId
                  ? "bg-accent-solid text-accent-solid-fg"
                  : "bg-elevated text-text-secondary hover:text-text-primary"
              )}
            >
              <span>No linked task (General focus)</span>
              {!timer.taskId ? <Check className="h-3.5 w-3.5" /> : null}
            </button>

            {openTasks.map((t) => {
              const selected = timer.taskId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTaskId(t.id);
                    setTaskPickerOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition cursor-pointer",
                    selected
                      ? "bg-accent-solid text-accent-solid-fg"
                      : "bg-elevated hover:bg-hover text-text-primary"
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{t.title}</p>
                    <p
                      className={cn(
                        "mt-0.5 text-[11px] tabular-nums",
                        selected ? "opacity-80" : "text-text-tertiary"
                      )}
                    >
                      {t.subject} · {t.actualMinutes}/{t.estimatedMinutes}m
                    </p>
                  </div>
                  {selected ? <Check className="h-3.5 w-3.5 shrink-0" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      </Modal>

      <QuickCaptureDrawer open={quickCaptureOpen} onClose={() => setQuickCaptureOpen(false)} />
    </div>
  );
}
