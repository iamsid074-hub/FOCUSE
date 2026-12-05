"use client";

import React from "react";
import type { FocusEnvironmentId } from "@/lib/types";

export interface FocusEnvironmentMeta {
  id: FocusEnvironmentId;
  name: string;
  description: string;
  isLight: boolean;
}

export const FOCUS_ENVIRONMENTS: FocusEnvironmentMeta[] = [
  {
    id: "minimal-black",
    name: "Minimal Black Room",
    description: "Pure obsidian stillness with zero visual noise",
    isLight: false,
  },
  {
    id: "rainy-night",
    name: "Rainy Night",
    description: "Slate midnight sky with gentle falling rain streaks",
    isLight: false,
  },
  {
    id: "cozy-library",
    name: "Cozy Library",
    description: "Warm amber reading lamp glow over deep walnut darks",
    isLight: false,
  },
  {
    id: "forest",
    name: "Forest",
    description: "Deep pine twilight with soft drifting canopy light",
    isLight: false,
  },
  {
    id: "ocean",
    name: "Ocean",
    description: "Calm horizon mist and slow oceanic tide motion",
    isLight: false,
  },
  {
    id: "midnight-desk",
    name: "Midnight Desk",
    description: "Soft overhead desk spotlight on matte graphite",
    isLight: false,
  },
  {
    id: "minimal-white",
    name: "Minimal White Room",
    description: "Clean architectural daylight paper surface",
    isLight: true,
  },
];

const RAIN_STREAKS = Array.from({ length: 24 }, (_, idx) => ({
  left: `${(idx * 4.3) % 100}%`,
  delay: `${(idx * 0.37) % 3}s`,
  duration: `${1.8 + (idx % 4) * 0.45}s`,
  height: `${28 + (idx % 3) * 18}px`,
}));

export function FocusEnvironmentBackdrop({
  environment,
  brightness,
}: {
  environment: FocusEnvironmentId;
  brightness: number;
}) {
  const opacityScale = Math.max(0.25, Math.min(1, brightness / 100));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-500"
      style={{ opacity: opacityScale }}
    >
      {environment === "minimal-black" && <div className="h-full w-full bg-[#050506]" />}

      {environment === "minimal-white" && <div className="h-full w-full bg-[#f5f5f4]" />}

      {environment === "rainy-night" && (
        <div className="relative h-full w-full bg-[#090c12]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(148,163,184,0.10),transparent_60%)]" />
          {RAIN_STREAKS.map((drop, i) => (
            <span
              key={i}
              className="absolute top-0 w-px bg-gradient-to-b from-transparent via-slate-300/30 to-transparent"
              style={{
                left: drop.left,
                height: drop.height,
                animation: `rain-fall ${drop.duration} linear ${drop.delay} infinite`,
              }}
            />
          ))}
        </div>
      )}

      {environment === "cozy-library" && (
        <div className="relative h-full w-full bg-[#120e0b]">
          <div className="animate-pulse-breath absolute -top-24 left-1/2 h-[420px] w-[520px] -translate-x-1/2 rounded-full bg-amber-500/10 blur-[110px]" />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />
        </div>
      )}

      {environment === "forest" && (
        <div className="relative h-full w-full bg-[#07100c]">
          <div className="animate-subtle-drift absolute top-1/4 left-1/3 h-96 w-96 rounded-full bg-emerald-500/10 blur-[120px]" />
          <div className="animate-pulse-breath absolute bottom-1/4 right-1/4 h-72 w-72 rounded-full bg-teal-500/8 blur-[100px]" />
        </div>
      )}

      {environment === "ocean" && (
        <div className="relative h-full w-full bg-[#060d14]">
          <div className="animate-subtle-drift absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-sky-900/20 via-cyan-950/10 to-transparent" />
          <div className="animate-pulse-breath absolute top-1/3 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-full bg-sky-400/8 blur-[120px]" />
        </div>
      )}

      {environment === "midnight-desk" && (
        <div className="relative h-full w-full bg-[#0b0b0e]">
          <div className="absolute -top-32 left-1/2 h-[380px] w-[420px] -translate-x-1/2 rounded-full bg-white/[0.06] blur-[90px]" />
          <div className="absolute inset-x-0 bottom-0 h-28 border-t border-white/[0.04] bg-black/30" />
        </div>
      )}
    </div>
  );
}
