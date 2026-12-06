"use client";

import React, { useState } from "react";
import {
  Bookmark,
  Pause,
  Play,
  Plus,
  Square,
  Timer,
  Trash2,
  Volume2,
} from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { useSound } from "@/components/providers/SoundProvider";
import { LiquidMenu } from "@/components/ui/LiquidMenu";
import { Badge, Button, Modal, PageHeader, Surface } from "@/components/ui/primitives";
import { SOUND_CHANNELS } from "@/lib/audio/sounds-catalog";
import { cn } from "@/lib/cn";
import { formatDurationSeconds } from "@/lib/format";
import type { SoundId } from "@/lib/types";

export default function SoundsPage() {
  const { workspace, saveSoundPreset, deleteSoundPreset } = useAppData();
  const {
    activeSounds,
    volumes,
    masterVolume,
    sleepTimerMinutes,
    sleepSecondsLeft,
    isAnyPlaying,
    toggleSound,
    setSoundVolume,
    setMasterVolume,
    stopAllSounds,
    setSleepTimer,
    applyPreset,
  } = useSound();

  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"All" | "Nature" | "Noise" | "Ambience">("All");

  const filteredChannels = SOUND_CHANNELS.filter(
    (c) => categoryFilter === "All" || c.category === categoryFilter
  );

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    const activeVolumes: Partial<Record<SoundId, number>> = {};
    for (const ch of SOUND_CHANNELS) {
      if (activeSounds[ch.id]) {
        activeVolumes[ch.id] = volumes[ch.id] ?? 0.5;
      }
    }
    saveSoundPreset({
      name: presetName.trim(),
      volumes: activeVolumes,
      masterVolume,
    });
    setPresetName("");
    setPresetModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ambient Sound Studio"
        subtitle="Real-time Web Audio synthesis mixer. Layer multiple channels for calm concentration."
        actions={
          <>
            <div className="hidden sm:flex items-center gap-2">
              <Button
                variant="secondary"
                disabled={!isAnyPlaying}
                onClick={() => setPresetModalOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Save Mix
              </Button>
              <Button variant="danger" disabled={!isAnyPlaying} onClick={stopAllSounds}>
                <Square className="h-3.5 w-3.5" />
                Stop All
              </Button>
            </div>
            <div className="sm:hidden">
              <LiquidMenu
                ariaLabel="Sound mixer actions"
                items={[
                  {
                    id: "save-mix",
                    label: isAnyPlaying ? "Save Current Mix" : "Play a sound to save mix",
                    icon: <Plus className="h-3.5 w-3.5" />,
                    onClick: () => {
                      if (isAnyPlaying) setPresetModalOpen(true);
                    },
                  },
                  {
                    id: "stop-all",
                    label: "Stop All Sounds",
                    icon: <Square className="h-3.5 w-3.5" />,
                    tone: "danger",
                    onClick: stopAllSounds,
                  },
                ]}
              />
            </div>
          </>
        }
      />

      {/* Master Volume & Sleep Timer Bar */}
      <Surface className="grid gap-5 p-5 md:grid-cols-2 md:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-elevated text-text-primary">
            <Volume2 className="h-4.5 w-4.5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-text-primary">Master Volume</span>
              <span className="font-mono tabular-nums text-text-secondary">
                {Math.round(masterVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={masterVolume}
              onChange={(e) => setMasterVolume(Number(e.target.value))}
              aria-label="Master volume"
              className="mt-2 w-full accent-white cursor-pointer"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <Timer className="h-4 w-4" />
            <span>
              Sleep Timer:{" "}
              {sleepSecondsLeft !== null ? (
                <span className="font-mono font-medium text-text-primary tabular-nums">
                  {formatDurationSeconds(sleepSecondsLeft)}
                </span>
              ) : (
                "Off"
              )}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[null, 15, 30, 60].map((mins) => (
              <button
                key={String(mins)}
                onClick={() => setSleepTimer(mins)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer",
                  sleepTimerMinutes === mins
                    ? "border-border-strong bg-elevated text-text-primary"
                    : "border-border-subtle text-text-secondary hover:text-text-primary"
                )}
              >
                {mins === null ? "Off" : `${mins}m`}
              </button>
            ))}
          </div>
        </div>
      </Surface>

      {/* Saved Presets */}
      {workspace.soundPresets.length > 0 ? (
        <Surface className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
            Saved Sound Combinations
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {workspace.soundPresets.map((preset) => (
              <div
                key={preset.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-elevated px-3.5 py-1.5"
              >
                <button
                  onClick={() => applyPreset(preset)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-text-primary hover:opacity-80 cursor-pointer"
                >
                  <Bookmark className="h-3 w-3" />
                  {preset.name}
                </button>
                <button
                  onClick={() => deleteSoundPreset(preset.id)}
                  aria-label={`Delete preset ${preset.name}`}
                  className="ml-1 text-text-tertiary hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </Surface>
      ) : null}

      {/* Category Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex max-w-full overflow-x-auto no-scrollbar rounded-full border border-border-subtle bg-surface p-1">
          {(["All", "Nature", "Noise", "Ambience"] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                "shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer",
                categoryFilter === cat
                  ? "bg-elevated text-text-primary shadow-sm"
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-text-tertiary">
          Powered by live Web Audio API synthesis (optional recorded assets supported in{" "}
          <code className="font-mono">/public/audio/</code>)
        </p>
      </div>

      {/* Sound Channels Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredChannels.map((channel) => {
          const isPlaying = Boolean(activeSounds[channel.id]);
          const vol = volumes[channel.id] ?? 0.5;
          return (
            <Surface
              key={channel.id}
              className={cn(
                "flex flex-col justify-between p-5 transition-colors",
                isPlaying && "border-border-strong bg-elevated/40"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-text-primary">{channel.name}</h3>
                    <Badge tone={isPlaying ? "success" : "neutral"}>
                      {isPlaying ? "Playing" : channel.category}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                    {channel.description}
                  </p>
                </div>

                <button
                  onClick={() => toggleSound(channel.id)}
                  aria-label={isPlaying ? `Pause ${channel.name}` : `Play ${channel.name}`}
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition cursor-pointer",
                    isPlaying
                      ? "bg-accent-solid text-accent-solid-fg"
                      : "bg-elevated text-text-primary hover:bg-hover"
                  )}
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4 ml-0.5" />
                  )}
                </button>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-[11px] text-text-tertiary">
                  <span>Web Audio Synth</span>
                  <span className="font-mono tabular-nums">{Math.round(vol * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={vol}
                  onChange={(e) => setSoundVolume(channel.id, Number(e.target.value))}
                  aria-label={`${channel.name} volume`}
                  className="mt-1.5 w-full accent-white cursor-pointer"
                />
              </div>
            </Surface>
          );
        })}
      </div>

      {/* Save Preset Modal */}
      <Modal
        open={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        title="Save Sound Combination"
        subtitle="Save the currently playing channels and volume balance."
      >
        <form onSubmit={handleSavePreset} className="space-y-4">
          <input
            type="text"
            required
            autoFocus
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="e.g., Late Night Rain + Brown Noise"
            className="w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-2.5 text-sm text-text-primary"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setPresetModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Mix</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
