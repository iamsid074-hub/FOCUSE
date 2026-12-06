"use client";

import React from "react";
import type { FocusEnvironmentId } from "@/lib/types";

export interface FocusEnvironmentMeta {
  id: FocusEnvironmentId;
  name: string;
  description: string;
  isLight: boolean;
  imageUrl?: string;
  swatchClass: string;
}

export const FOCUS_ENVIRONMENTS: FocusEnvironmentMeta[] = [
  {
    id: "minimal-black",
    name: "Minimal Black Room",
    description: "Pure obsidian stillness with zero visual noise",
    isLight: false,
    swatchClass: "bg-[#050506]",
  },
  {
    id: "rainy-night",
    name: "Rainy Night",
    description: "Raindrops on glass overlooking distant city lights",
    isLight: false,
    imageUrl: "/environments/rainy-night.jpg",
    swatchClass: "bg-slate-900",
  },
  {
    id: "cozy-library",
    name: "Cozy Library",
    description: "Quiet walnut bookshelves and warm amber lamp glow",
    isLight: false,
    imageUrl: "/environments/cozy-library.jpg",
    swatchClass: "bg-amber-950",
  },
  {
    id: "forest",
    name: "Forest",
    description: "Misty twilight evergreen pines and moss stillness",
    isLight: false,
    imageUrl: "/environments/forest.jpg",
    swatchClass: "bg-emerald-950",
  },
  {
    id: "ocean",
    name: "Ocean",
    description: "Calm moonlit navy horizon and gentle surf mist",
    isLight: false,
    imageUrl: "/environments/ocean.jpg",
    swatchClass: "bg-sky-950",
  },
  {
    id: "midnight-desk",
    name: "Midnight Desk",
    description: "Warm overhead task lamp on matte dark walnut",
    isLight: false,
    imageUrl: "/environments/midnight-desk.jpg",
    swatchClass: "bg-zinc-900",
  },
  {
    id: "minimal-white",
    name: "Minimal White Room",
    description: "Clean architectural daylight paper surface",
    isLight: true,
    swatchClass: "bg-[#f5f5f4]",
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
  const meta = FOCUS_ENVIRONMENTS.find((e) => e.id === environment) ?? FOCUS_ENVIRONMENTS[0];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-black transition-all duration-500"
    >
      {/* Solid Minimal Rooms */}
      {environment === "minimal-black" && (
        <div className="h-full w-full bg-[#050506]" style={{ opacity: opacityScale }} />
      )}

      {environment === "minimal-white" && (
        <div className="h-full w-full bg-[#f5f5f4]" style={{ opacity: opacityScale }} />
      )}

      {/* Real Scenic Photographic Environments */}
      {meta.imageUrl ? (
        <div className="relative h-full w-full" style={{ opacity: opacityScale }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={meta.imageUrl}
            alt=""
            className="animate-subtle-drift h-full w-full scale-[1.03] object-cover select-none"
          />
          {/* Balanced dark radial vignette for crisp bold white timer legibility */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(0,0,0,0.48),rgba(0,0,0,0.72)_80%)]" />
        </div>
      ) : null}

      {/* Lightweight Ambient Motion Layers */}
      {environment === "rainy-night" && (
        <div className="absolute inset-0" style={{ opacity: opacityScale }}>
          {RAIN_STREAKS.map((drop, i) => (
            <span
              key={i}
              className="absolute top-0 w-px bg-gradient-to-b from-transparent via-slate-200/35 to-transparent"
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
        <div
          className="animate-pulse-breath absolute bottom-8 right-12 h-72 w-72 rounded-full bg-amber-500/12 blur-[100px]"
          style={{ opacity: opacityScale }}
        />
      )}

      {environment === "forest" && (
        <div
          className="animate-pulse-breath absolute top-1/4 left-1/3 h-80 w-80 rounded-full bg-emerald-400/8 blur-[120px]"
          style={{ opacity: opacityScale }}
        />
      )}

      {environment === "ocean" && (
        <div
          className="animate-pulse-breath absolute top-1/3 left-1/2 h-64 w-[540px] -translate-x-1/2 rounded-full bg-sky-300/8 blur-[110px]"
          style={{ opacity: opacityScale }}
        />
      )}
    </div>
  );
}
