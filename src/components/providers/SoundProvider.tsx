"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { soundEngine } from "@/lib/audio/sound-engine";
import { SOUND_CHANNELS } from "@/lib/audio/sounds-catalog";
import type { SoundId, SoundPreset } from "@/lib/types";
import { useAppData } from "./AppDataProvider";

interface SoundContextValue {
  activeSounds: Partial<Record<SoundId, boolean>>;
  volumes: Record<SoundId, number>;
  masterVolume: number;
  sleepTimerMinutes: number | null;
  sleepSecondsLeft: number | null;
  isAnyPlaying: boolean;
  toggleSound: (id: SoundId) => void;
  setSoundVolume: (id: SoundId, volume: number) => void;
  setMasterVolume: (volume: number) => void;
  stopAllSounds: () => void;
  setSleepTimer: (minutes: number | null) => void;
  applyPreset: (preset: SoundPreset) => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

const DEFAULT_VOLUMES: Record<SoundId, number> = SOUND_CHANNELS.reduce(
  (acc, ch) => {
    acc[ch.id] = 0.5;
    return acc;
  },
  {} as Record<SoundId, number>
);

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const { workspace, updateSettings } = useAppData();
  const [activeSounds, setActiveSounds] = useState<Partial<Record<SoundId, boolean>>>({});
  const [volumes, setVolumes] = useState<Record<SoundId, number>>(() => ({
    ...DEFAULT_VOLUMES,
    ...workspace.settings.soundVolumes,
  }));
  const [masterVolume, setMasterVolumeState] = useState<number>(
    workspace.settings.soundMasterVolume ?? 0.7
  );
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);
  const sleepEndMsRef = useRef<number | null>(null);

  useEffect(() => {
    soundEngine.setMasterVolume(masterVolume);
  }, [masterVolume]);

  const stopAllSounds = useCallback(() => {
    soundEngine.stopAll();
    setActiveSounds({});
    setSleepTimerMinutes(null);
    setSleepSecondsLeft(null);
    sleepEndMsRef.current = null;
  }, []);

  const setSleepTimer = useCallback((minutes: number | null) => {
    setSleepTimerMinutes(minutes);
    if (minutes === null) {
      sleepEndMsRef.current = null;
      setSleepSecondsLeft(null);
    } else {
      sleepEndMsRef.current = Date.now() + minutes * 60 * 1000;
      setSleepSecondsLeft(minutes * 60);
    }
  }, []);

  useEffect(() => {
    if (sleepTimerMinutes === null) return;
    const interval = window.setInterval(() => {
      if (!sleepEndMsRef.current) return;
      const left = Math.max(0, Math.ceil((sleepEndMsRef.current - Date.now()) / 1000));
      setSleepSecondsLeft(left);
      if (left <= 0) {
        stopAllSounds();
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [sleepTimerMinutes, stopAllSounds]);

  const toggleSound = useCallback(
    (id: SoundId) => {
      setActiveSounds((prev) => {
        const nextActive = !prev[id];
        if (nextActive) {
          soundEngine.startChannel(id, volumes[id] ?? 0.5);
        } else {
          soundEngine.stopChannel(id);
        }
        return { ...prev, [id]: nextActive };
      });
    },
    [volumes]
  );

  const setSoundVolume = useCallback(
    (id: SoundId, volume: number) => {
      const clamped = Math.max(0, Math.min(1, volume));
      setVolumes((prev) => {
        const next = { ...prev, [id]: clamped };
        updateSettings({ soundVolumes: next });
        return next;
      });
      if (activeSounds[id]) {
        soundEngine.setChannelVolume(id, clamped);
      }
    },
    [activeSounds, updateSettings]
  );

  const setMasterVolume = useCallback(
    (volume: number) => {
      const clamped = Math.max(0, Math.min(1, volume));
      setMasterVolumeState(clamped);
      soundEngine.setMasterVolume(clamped);
      updateSettings({ soundMasterVolume: clamped });
    },
    [updateSettings]
  );

  const applyPreset = useCallback(
    (preset: SoundPreset) => {
      soundEngine.stopAll();
      const nextActive: Partial<Record<SoundId, boolean>> = {};
      const nextVolumes = { ...volumes };

      for (const ch of SOUND_CHANNELS) {
        const vol = preset.volumes[ch.id];
        if (typeof vol === "number" && vol > 0) {
          nextVolumes[ch.id] = vol;
          nextActive[ch.id] = true;
          soundEngine.startChannel(ch.id, vol);
        } else {
          nextActive[ch.id] = false;
        }
      }

      setVolumes(nextVolumes);
      setActiveSounds(nextActive);
      setMasterVolume(preset.masterVolume ?? 0.7);
      updateSettings({ soundVolumes: nextVolumes });
    },
    [volumes, setMasterVolume, updateSettings]
  );

  const isAnyPlaying = Object.values(activeSounds).some(Boolean);

  return (
    <SoundContext.Provider
      value={{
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
      }}
    >
      {children}
    </SoundContext.Provider>
  );
}

export function useSound() {
  const ctx = useContext(SoundContext);
  if (!ctx) throw new Error("useSound must be used inside SoundProvider");
  return ctx;
}
