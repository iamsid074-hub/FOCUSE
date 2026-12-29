"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Award,
  BarChart3,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileText,
  GraduationCap,
  Home,
  Menu,
  Palette,
  Sliders,
  Sparkles,
  Timer,
  User,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { useSound } from "@/components/providers/SoundProvider";
import { useTimer } from "@/components/providers/TimerProvider";
import { QuickCaptureDrawer } from "@/components/focus/QuickCaptureDrawer";
import { SessionCompleteModal } from "@/components/focus/SessionCompleteModal";
import { ACHIEVEMENTS_CATALOG } from "@/lib/analytics/metrics";
import { cn } from "@/lib/cn";
import { formatDurationSeconds } from "@/lib/format";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Home", href: "/", icon: Home },
      { label: "Focus Room", href: "/focus", icon: Timer },
      { label: "Course", href: "/course", icon: GraduationCap },
      { label: "Tasks", href: "/tasks", icon: CheckSquare },
      { label: "Sounds", href: "/sounds", icon: Volume2 },
      { label: "Notes", href: "/notes", icon: FileText },
    ],
  },
  {
    title: "INSIGHTS",
    items: [
      { label: "Analytics", href: "/analytics", icon: BarChart3 },
      { label: "Study Calendar", href: "/calendar", icon: Calendar },
      { label: "Achievements", href: "/achievements", icon: Award },
    ],
  },
  {
    title: "INTELLIGENCE",
    items: [{ label: "AI Study Assistant", href: "/assistant", icon: Sparkles }],
  },
  {
    title: "SETTINGS",
    items: [
      { label: "Profile", href: "/settings/profile", icon: User },
      { label: "Preferences", href: "/settings/preferences", icon: Sliders },
      { label: "Appearance", href: "/settings/appearance", icon: Palette },
    ],
  },
];

const MOBILE_PRIMARY_NAV: NavItem[] = [
  { label: "Home", href: "/", icon: Home },
  { label: "Focus", href: "/focus", icon: Timer },
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Notes", href: "/notes", icon: FileText },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFocusRoute = pathname === "/focus";
  const prefersReducedMotion = useReducedMotion();
  const {
    workspace,
    user,
    pendingLocalImport,
    importLocalToCloud,
    dismissLocalImport,
    newlyUnlockedBadgeIds,
    dismissUnlockedBadges,
  } = useAppData();
  const { timer, displaySeconds } = useTimer();
  const { isAnyPlaying } = useSound();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [importingLocal, setImportingLocal] = useState(false);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem("focus_os_sidebar_collapsed", String(next));
      return next;
    });
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setQuickCaptureOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const unlockedDef =
    newlyUnlockedBadgeIds.length > 0
      ? ACHIEVEMENTS_CATALOG.find((a) => a.id === newlyUnlockedBadgeIds[0])
      : null;

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-canvas text-text-primary">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col shrink-0 border-r border-border-subtle bg-surface/60 transition-all duration-200 sticky top-0 h-screen",
          collapsed ? "w-[68px]" : "w-60"
        )}
      >
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between px-3.5 border-b border-border-subtle">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-solid text-accent-solid-fg text-xs font-bold tracking-tight">
              F
            </div>
            {!collapsed ? (
              <span className="text-sm font-semibold tracking-tight whitespace-nowrap">
                FOCUS OS
              </span>
            ) : null}
          </Link>
          <button
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-full p-1.5 text-text-tertiary hover:bg-elevated hover:text-text-primary cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {!collapsed ? (
                <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-wider text-text-tertiary">
                  {group.title}
                </p>
              ) : (
                <div className="my-1.5 h-px bg-border-subtle mx-2" />
              )}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const active =
                    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded-full px-3 py-2 text-[13px] font-medium transition-colors",
                          active
                            ? "bg-elevated text-text-primary"
                            : "text-text-secondary hover:bg-elevated/60 hover:text-text-primary",
                          collapsed && "justify-center px-0"
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!collapsed ? <span className="truncate">{item.label}</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Utility Actions */}
        <div className="border-t border-border-subtle p-3 space-y-2">
          <button
            onClick={() => setQuickCaptureOpen(true)}
            title="Quick Capture (Ctrl/Cmd + J)"
            className={cn(
              "flex w-full items-center gap-2 rounded-full bg-elevated px-3.5 py-2 text-xs font-medium text-text-primary hover:bg-hover transition-colors cursor-pointer",
              collapsed && "justify-center px-0"
            )}
          >
            <Zap className="h-3.5 w-3.5 shrink-0" />
            {!collapsed ? (
              <>
                <span className="flex-1 text-left">Quick Capture</span>
                <kbd className="text-[10px] text-text-tertiary font-mono">⌘J</kbd>
              </>
            ) : null}
          </button>

          {!collapsed ? (
            <Link
              href={user ? "/settings/profile" : "/auth"}
              className="flex items-center justify-between rounded-full px-3 py-1.5 text-[11px] text-text-secondary hover:bg-elevated/60"
            >
              <span className="truncate">
                {user ? workspace.profile.fullName : "Local Workspace"}
              </span>
              <span className="text-[10px] text-text-tertiary">
                Lv.{workspace.profile.level}
              </span>
            </Link>
          ) : null}
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={cn(
          "flex flex-1 flex-col min-w-0 md:pb-0",
          isFocusRoute
            ? "pb-0"
            : "pb-24 [@media(orientation:landscape)_and_(max-height:540px)]:pb-4"
        )}
      >
        {/* Top contextual bar (Mobile Header + Active Timer/Audio status) */}
        <header
          className={cn(
            "sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border-subtle bg-canvas/85 px-4 backdrop-blur-xl md:px-8 [@media(orientation:landscape)_and_(max-height:540px)]:h-11",
            isFocusRoute && "hidden"
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/" className="flex items-center gap-2 md:hidden shrink-0">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-solid text-accent-solid-fg text-xs font-bold">
                F
              </div>
              <span className="text-sm font-semibold tracking-tight">FOCUS OS</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {timer.status !== "idle" && pathname !== "/focus" ? (
              <Link
                href="/focus"
                className="flex items-center gap-2 rounded-full border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-elevated"
              >
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    timer.status === "running" ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                  )}
                />
                <span className="tabular-nums font-mono">{formatDurationSeconds(displaySeconds)}</span>
                <span className="hidden sm:inline text-text-secondary">
                  {timer.sessionType === "focus" ? "Focusing" : "Break"}
                </span>
              </Link>
            ) : null}

            {isAnyPlaying && pathname !== "/sounds" ? (
              <Link
                href="/sounds"
                className="hidden sm:flex items-center gap-1.5 rounded-full border border-border-subtle bg-elevated px-2.5 py-1.5 text-xs text-text-secondary hover:text-text-primary"
                aria-label="Ambient audio playing"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Audio On</span>
              </Link>
            ) : null}

            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex md:hidden items-center justify-center rounded-full bg-elevated h-9 w-9 text-text-primary hover:bg-hover transition active:scale-[0.94] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main
          className={cn(
            "flex-1",
            isFocusRoute
              ? "w-full p-0"
              : "mx-auto w-full max-w-6xl px-4 sm:px-6 md:px-8 md:py-8 [@media(orientation:landscape)_and_(max-height:540px)]:py-3 py-5"
          )}
        >
          {user && pendingLocalImport && !isFocusRoute ? (
            <div className="mb-5 flex flex-col gap-3 rounded-[24px] border border-border-strong bg-surface p-4 sm:flex-row sm:items-center sm:justify-between apple-surface">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-text-primary">
                  Import local data into your account?
                </p>
                <p className="mt-0.5 text-[11px] text-text-secondary tabular-nums">
                  Found {pendingLocalImport.tasks} tasks · {pendingLocalImport.sessions} sessions ·{" "}
                  {pendingLocalImport.notes} notes saved locally on this device.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={dismissLocalImport}
                  className="rounded-full px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-elevated cursor-pointer"
                >
                  Skip
                </button>
                <button
                  type="button"
                  disabled={importingLocal}
                  onClick={async () => {
                    setImportingLocal(true);
                    try {
                      await importLocalToCloud();
                    } finally {
                      setImportingLocal(false);
                    }
                  }}
                  className="rounded-full bg-accent-solid px-4 py-1.5 text-xs font-semibold text-accent-solid-fg transition active:scale-[0.97] disabled:opacity-50 cursor-pointer"
                >
                  {importingLocal ? "Importing..." : "Import Now"}
                </button>
              </div>
            </div>
          ) : null}

          <AnimatePresence initial={false}>
            <motion.div
              key={pathname}
              className={isFocusRoute ? "min-h-[100dvh] w-full" : undefined}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Floating Apple-style Mobile Bottom Navigation Pill (hidden on Focus Room) */}
      {!isFocusRoute ? (
        <nav
          className="apple-surface fixed bottom-3 inset-x-3 z-30 flex items-center justify-around rounded-full border border-border-strong bg-surface/90 px-2 py-1.5 backdrop-blur-xl md:hidden [@media(orientation:landscape)_and_(max-height:540px)]:hidden"
          aria-label="Mobile navigation"
        >
          {MOBILE_PRIMARY_NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-full px-3.5 py-1.5 text-[10px] font-medium transition-colors",
                  active
                    ? "bg-elevated text-text-primary"
                    : "text-text-tertiary hover:text-text-secondary"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      ) : null}

      {/* Mobile Full Navigation Drawer (layered backdrop + spring sheet + staggered sections) */}
      <AnimatePresence>
        {mobileMenuOpen ? (
          <motion.div
            key="mobile-nav-backdrop"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-md md:hidden"
          >
            <motion.div
              key="mobile-nav-sheet"
              initial={prefersReducedMotion ? false : { x: "100%", opacity: 0.9, scale: 0.985 }}
              animate={{ x: "0%", opacity: 1, scale: 1 }}
              exit={{ x: "100%", opacity: 0.88, scale: 0.985 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 380, damping: 34, mass: 0.85 }
              }
              onClick={(e) => e.stopPropagation()}
              className="ml-auto flex h-full w-[82vw] max-w-xs flex-col rounded-l-[32px] border-l border-border-subtle bg-surface/95 backdrop-blur-2xl p-5 overflow-y-auto shadow-2xl will-change-transform"
            >
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.04, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center justify-between pb-4 border-b border-border-subtle"
              >
                <span className="text-sm font-semibold">Navigation</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-full bg-elevated p-2 text-text-tertiary hover:text-text-primary transition active:scale-[0.94] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>

              <div className="mt-4 space-y-5 flex-1">
                {NAV_GROUPS.map((group, groupIdx) => (
                  <motion.div
                    key={group.title}
                    initial={prefersReducedMotion ? false : { opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      delay: 0.07 + groupIdx * 0.045,
                      duration: 0.32,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-wider text-text-tertiary">
                      {group.title}
                    </p>
                    <ul className="space-y-1">
                      {group.items.map((item) => {
                        const active =
                          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                        const Icon = item.icon;
                        return (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              onClick={() => setMobileMenuOpen(false)}
                              className={cn(
                                "flex items-center gap-2.5 rounded-full px-3.5 py-2.5 text-sm font-medium transition active:scale-[0.98]",
                                active
                                  ? "bg-elevated text-text-primary"
                                  : "text-text-secondary hover:bg-elevated/60"
                              )}
                            >
                              <Icon className="h-4 w-4" />
                              <span>{item.label}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </motion.div>
                ))}
              </div>

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: 0.07 + NAV_GROUPS.length * 0.045,
                  duration: 0.32,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="border-t border-border-subtle pt-4 space-y-2"
              >
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setQuickCaptureOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-elevated px-4 py-2.5 text-xs font-medium text-text-primary transition active:scale-[0.98] cursor-pointer"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Quick Capture Note
                </button>
                <Link
                  href={user ? "/settings/profile" : "/auth"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-full bg-accent-solid px-4 py-2.5 text-center text-xs font-semibold text-accent-solid-fg transition active:scale-[0.98]"
                >
                  {user ? "Manage Account" : "Sign In / Sync"}
                </Link>
              </motion.div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Achievement Toast */}
      {unlockedDef ? (
        <div className="apple-surface fixed bottom-24 right-4 z-50 md:bottom-6 md:right-6 max-w-xs rounded-[26px] border border-border-strong bg-surface/95 p-4 shadow-2xl backdrop-blur-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400">
                <Award className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                  Achievement Unlocked
                </p>
                <p className="text-sm font-semibold text-text-primary">{unlockedDef.title}</p>
                <p className="text-xs text-text-secondary">{unlockedDef.description}</p>
              </div>
            </div>
            <button
              onClick={dismissUnlockedBadges}
              aria-label="Dismiss achievement"
              className="text-text-tertiary hover:text-text-primary cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      <SessionCompleteModal />
      <QuickCaptureDrawer open={quickCaptureOpen} onClose={() => setQuickCaptureOpen(false)} />
    </div>
  );
}
