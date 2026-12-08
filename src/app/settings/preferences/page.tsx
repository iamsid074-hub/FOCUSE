"use client";

import React, { useState } from "react";
import { Bell, Download, Plus, ShieldAlert, Volume2, X } from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { LiquidSelect } from "@/components/ui/LiquidSelect";
import { Badge, Button, PageHeader, Surface } from "@/components/ui/primitives";
import { soundEngine } from "@/lib/audio/sound-engine";
import { triggerHaptic } from "@/lib/haptics";
import { useHydrated } from "@/lib/hooks/useHydrated";

export default function PreferencesSettingsPage() {
  const { workspace, updateSettings } = useAppData();
  const hydrated = useHydrated();
  const s = workspace.settings;

  const [domainInput, setDomainInput] = useState("");
  const [notifOverride, setNotifOverride] = useState<string | null>(null);
  const notifStatus =
    notifOverride ??
    (hydrated
      ? "Notification" in window
        ? Notification.permission
        : "unsupported"
      : "checking");

  const requestNotificationPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifOverride("unsupported");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifOverride(perm);
    if (perm === "granted") {
      updateSettings({ browserNotifications: true });
    }
  };

  const addDistractionDomain = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = domainInput
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0];
    if (!cleaned || s.distractionDomains.includes(cleaned)) return;
    updateSettings({ distractionDomains: [...s.distractionDomains, cleaned] });
    setDomainInput("");
  };

  const removeDomain = (domain: string) => {
    updateSettings({
      distractionDomains: s.distractionDomains.filter((d) => d !== domain),
    });
  };

  const exportExtensionManifestConfig = () => {
    const payload = {
      schemaVersion: 1,
      source: "FOCUS OS",
      blockedDomains: s.distractionDomains,
      focusRemindersEnabled: s.focusRemindersEnabled,
      updatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "focus-os-distraction-rules.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Preferences"
        subtitle="Configure timer defaults, productivity goals, notifications, and distraction rules."
      />

      {/* Focus Timer & Mode */}
      <Surface className="p-6 space-y-5">
        <h2 className="text-sm font-semibold tracking-tight">Focus Timer & Automation</h2>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-xs text-text-secondary">Pomodoro (min)</label>
            <input
              type="number"
              min={5}
              max={120}
              value={s.defaultPomodoroMin}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (e.target.value !== "" && Number.isFinite(n)) {
                  updateSettings({ defaultPomodoroMin: Math.max(5, Math.min(120, Math.round(n))) });
                }
              }}
              className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-3.5 py-2.5 text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs text-text-secondary">Short Break (min)</label>
            <input
              type="number"
              min={1}
              max={30}
              value={s.shortBreakMin}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (e.target.value !== "" && Number.isFinite(n)) {
                  updateSettings({ shortBreakMin: Math.max(1, Math.min(30, Math.round(n))) });
                }
              }}
              className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-3.5 py-2.5 text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs text-text-secondary">Long Break (min)</label>
            <input
              type="number"
              min={5}
              max={60}
              value={s.longBreakMin}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (e.target.value !== "" && Number.isFinite(n)) {
                  updateSettings({ longBreakMin: Math.max(5, Math.min(60, Math.round(n))) });
                }
              }}
              className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-3.5 py-2.5 text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs text-text-secondary">Long Break Interval</label>
            <input
              type="number"
              min={2}
              max={8}
              value={s.sessionsBeforeLongBreak}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (e.target.value !== "" && Number.isFinite(n)) {
                  updateSettings({ sessionsBeforeLongBreak: Math.max(2, Math.min(8, Math.round(n))) });
                }
              }}
              className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-elevated px-3.5 py-2.5 text-sm text-text-primary"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-border-subtle">
          <label className="flex items-center justify-between text-xs cursor-pointer">
            <span>Auto-start breaks when a focus session finishes</span>
            <input
              type="checkbox"
              checked={s.autoStartBreaks}
              onChange={(e) => updateSettings({ autoStartBreaks: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between text-xs cursor-pointer">
            <span>Auto-start next focus session when a break finishes</span>
            <input
              type="checkbox"
              checked={s.autoStartSessions}
              onChange={(e) => updateSettings({ autoStartSessions: e.target.checked })}
            />
          </label>
          <div className="flex items-center justify-between gap-3">
            <label className="flex flex-1 items-center justify-between gap-3 text-xs cursor-pointer">
              <span>Play completion chime sound (3x)</span>
              <input
                type="checkbox"
                checked={s.soundNotifications}
                onChange={(e) => updateSettings({ soundNotifications: e.target.checked })}
              />
            </label>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                soundEngine.unlock();
                triggerHaptic([20, 60, 20]);
                void soundEngine.playCompletionChime(3);
              }}
            >
              <Volume2 className="h-3.5 w-3.5" />
              Test Chime
            </Button>
          </div>
          <label className="flex items-center justify-between text-xs cursor-pointer">
            <span>Auto-hide Focus Room controls when timer runs</span>
            <input
              type="checkbox"
              checked={s.deepFocusHideUi}
              onChange={(e) => updateSettings({ deepFocusHideUi: e.target.checked })}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-elevated/60 p-3.5">
          <div className="flex items-center gap-2.5 text-xs">
            <Bell className="h-4 w-4 text-text-secondary" />
            <div>
              <p className="font-medium text-text-primary">Browser Notifications</p>
              <p className="text-[11px] text-text-secondary">Permission status: {notifStatus}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {notifStatus !== "granted" && notifStatus !== "unsupported" ? (
              <Button size="sm" variant="secondary" onClick={() => void requestNotificationPermission()}>
                Enable Permission
              </Button>
            ) : (
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <span>Notify on completion</span>
                <input
                  type="checkbox"
                  checked={s.browserNotifications}
                  onChange={(e) => updateSettings({ browserNotifications: e.target.checked })}
                />
              </label>
            )}
          </div>
        </div>
      </Surface>

      {/* Productivity & Streaks */}
      <Surface className="p-6 space-y-4">
        <h2 className="text-sm font-semibold tracking-tight">Productivity Targets & Streaks</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-text-secondary">Daily Study Goal (minutes)</label>
            <input
              type="number"
              min={15}
              max={720}
              step={15}
              value={s.dailyGoalMinutes}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (e.target.value !== "" && Number.isFinite(n)) {
                  updateSettings({ dailyGoalMinutes: Math.max(15, Math.min(720, Math.round(n))) });
                }
              }}
              className="mt-1.5 w-full rounded-xl border border-border-subtle bg-elevated px-3 py-2 text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs text-text-secondary">Weekly Study Goal (minutes)</label>
            <input
              type="number"
              min={60}
              max={4200}
              step={30}
              value={s.weeklyGoalMinutes}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (e.target.value !== "" && Number.isFinite(n)) {
                  updateSettings({ weeklyGoalMinutes: Math.max(60, Math.min(4200, Math.round(n))) });
                }
              }}
              className="mt-1.5 w-full rounded-xl border border-border-subtle bg-elevated px-3 py-2 text-sm text-text-primary"
            />
          </div>
        </div>
        <label className="flex items-center justify-between text-xs cursor-pointer pt-1">
          <span>Pause streak requirement on weekends (Saturday & Sunday)</span>
          <input
            type="checkbox"
            checked={s.streakWeekendPause}
            onChange={(e) => updateSettings({ streakWeekendPause: e.target.checked })}
          />
        </label>
      </Surface>

      {/* Website Distraction Management (Extension-ready architecture) */}
      <Surface className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-text-secondary" />
              <h2 className="text-sm font-semibold tracking-tight">
                Website Distraction Management
              </h2>
              <Badge>Extension-Ready</Badge>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              Web applications cannot block other browser tabs without a companion browser extension. Define your distracting websites here to display active focus reminders and export rules for future extension integration.
            </p>
          </div>
        </div>

        <form onSubmit={addDistractionDomain} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="e.g., youtube.com, x.com, reddit.com"
            className="h-10 flex-1 rounded-full border border-border-subtle bg-elevated px-4 text-xs text-text-primary focus:outline-none"
          />
          <Button type="submit" size="sm">
            <Plus className="h-3.5 w-3.5" />
            Add Domain
          </Button>
        </form>

        {s.distractionDomains.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {s.distractionDomains.map((domain) => (
              <span
                key={domain}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-elevated px-3 py-1 text-xs"
              >
                {domain}
                <button
                  onClick={() => removeDomain(domain)}
                  aria-label={`Remove ${domain}`}
                  className="text-text-tertiary hover:text-rose-400 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-text-tertiary">No distracting domains listed yet.</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle">
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={s.focusRemindersEnabled}
              onChange={(e) => updateSettings({ focusRemindersEnabled: e.target.checked })}
            />
            Show Focus Room reminder pill during active sessions
          </label>
          <Button size="sm" variant="secondary" onClick={exportExtensionManifestConfig}>
            <Download className="h-3.5 w-3.5" />
            Export Extension Rules
          </Button>
        </div>
      </Surface>

      {/* General / Language-ready */}
      <Surface className="p-6 space-y-3">
        <h2 className="text-sm font-semibold tracking-tight">Language & Localization</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-text-primary">Interface Language</p>
            <p className="text-[11px] text-text-secondary">
              Locale-ready architecture; English is currently active.
            </p>
          </div>
          <LiquidSelect
            size="sm"
            align="right"
            value={s.language}
            onChange={(val) => updateSettings({ language: val })}
            ariaLabel="Language"
            options={[{ value: "en", label: "English (US)" }]}
          />
        </div>
      </Surface>
    </div>
  );
}
