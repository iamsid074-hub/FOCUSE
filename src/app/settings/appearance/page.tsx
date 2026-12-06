"use client";

import React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { FOCUS_ENVIRONMENTS } from "@/components/focus/FocusEnvironments";
import { LiquidSelect } from "@/components/ui/LiquidSelect";
import { PageHeader, Surface } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import type { ThemeMode, TimeFormat, UserSettings } from "@/lib/types";

export default function AppearanceSettingsPage() {
  const { workspace, updateSettings } = useAppData();
  const { theme } = useTheme();
  const s = workspace.settings;

  const themes: Array<{ id: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "dark", label: "Dark", icon: Moon },
    { id: "light", label: "Light", icon: Sun },
    { id: "system", label: "System", icon: Monitor },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Appearance"
        subtitle="Customize theme mode, clock formatting, and your default Focus Room atmosphere."
      />

      {/* Theme Selector */}
      <Surface className="p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">Theme</h2>
          <p className="text-xs text-text-secondary">
            Dark mode is enabled by default for low-strain evening and studio sessions.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {themes.map((t) => {
            const Icon = t.icon;
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                onClick={() => updateSettings({ theme: t.id })}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-full border py-3.5 text-xs font-medium transition active:scale-[0.97] cursor-pointer",
                  active
                    ? "border-accent-solid bg-elevated text-text-primary shadow-sm"
                    : "border-border-subtle text-text-secondary hover:bg-elevated/50"
                )}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </Surface>

      {/* Time & Date Formatting */}
      <Surface className="p-6 space-y-4">
        <h2 className="text-sm font-semibold tracking-tight">Time & Date Formatting</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-text-secondary">Clock Format</label>
            <div className="mt-1.5">
              <LiquidSelect
                fullWidth
                value={s.timeFormat}
                onChange={(val) => updateSettings({ timeFormat: val as TimeFormat })}
                ariaLabel="Clock Format"
                options={[
                  { value: "24h", label: "24-hour (19:30)" },
                  { value: "12h", label: "12-hour (7:30 PM)" },
                ]}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-text-secondary">Date Format</label>
            <div className="mt-1.5">
              <LiquidSelect
                fullWidth
                value={s.dateFormat}
                onChange={(val) =>
                  updateSettings({ dateFormat: val as UserSettings["dateFormat"] })
                }
                ariaLabel="Date Format"
                options={[
                  { value: "MMM d, yyyy", label: "Dec 5, 2026" },
                  { value: "dd/MM/yyyy", label: "05/12/2026" },
                  { value: "yyyy-MM-dd", label: "2026-12-05" },
                ]}
              />
            </div>
          </div>
        </div>
      </Surface>

      {/* Default Focus Room Environment */}
      <Surface className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold tracking-tight">Default Focus Environment</h2>
            <p className="text-xs text-text-secondary">
              Atmosphere and brightness applied when entering Focus Room.
            </p>
          </div>
          <span className="font-mono text-xs text-text-secondary tabular-nums">
            {s.environmentBrightness}% brightness
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {FOCUS_ENVIRONMENTS.map((env) => {
            const active = s.defaultEnvironment === env.id;
            return (
              <button
                key={env.id}
                onClick={() => updateSettings({ defaultEnvironment: env.id })}
                className={cn(
                  "flex items-center gap-3.5 rounded-[22px] border p-3 text-left transition active:scale-[0.98] cursor-pointer",
                  active
                    ? "border-accent-solid bg-elevated"
                    : "border-border-subtle hover:bg-elevated/50"
                )}
              >
                <div
                  className={cn(
                    "h-12 w-16 shrink-0 overflow-hidden rounded-2xl border border-border-subtle",
                    env.swatchClass
                  )}
                >
                  {env.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={env.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text-primary">{env.name}</p>
                  <p className="mt-0.5 text-[11px] text-text-secondary line-clamp-2">
                    {env.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-2">
          <label className="block text-xs text-text-secondary mb-1.5">
            Default Room Brightness
          </label>
          <input
            type="range"
            min={30}
            max={100}
            value={s.environmentBrightness}
            onChange={(e) => updateSettings({ environmentBrightness: Number(e.target.value) })}
            className="w-full accent-white cursor-pointer"
          />
        </div>
      </Surface>
    </div>
  );
}
