"use client";

let silentAudioEl: HTMLAudioElement | null = null;

/**
 * Generates a valid 1-second silent PCM WAV so Android/iOS lock screens
 * recognize active MediaSession controls even when ambient audio channels are off.
 */
function createSilentWavBlobUrl(): string {
  const sampleRate = 8000;
  const numSamples = sampleRate; // 1 second of silence
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeAscii(36, "data");
  view.setUint32(40, dataSize, true);

  const blob = new Blob([buffer], { type: "audio/wav" });
  return URL.createObjectURL(blob);
}

function getSilentAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!silentAudioEl) {
    const audio = new Audio(createSilentWavBlobUrl());
    audio.loop = true;
    audio.volume = 0.01;
    audio.setAttribute("playsinline", "true");
    silentAudioEl = audio;
  }
  return silentAudioEl;
}

export function startMediaKeepAlive() {
  const audio = getSilentAudio();
  if (!audio) return;
  if (audio.paused) {
    void audio.play().catch(() => {
      // Autoplay may be blocked before user gesture
    });
  }
}

export function pauseMediaKeepAlive() {
  if (!silentAudioEl) return;
  if (!silentAudioEl.paused) {
    silentAudioEl.pause();
  }
}

export function stopMediaKeepAlive() {
  if (!silentAudioEl) return;
  silentAudioEl.pause();
  silentAudioEl.currentTime = 0;
}

export interface TimerMediaSessionPayload {
  status: "idle" | "running" | "paused";
  title: string;
  subtitle: string;
  durationSec: number;
  elapsedSec: number;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
}

export function syncTimerMediaSession(payload: TimerMediaSessionPayload) {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;

  const ms = navigator.mediaSession;
  if (payload.status === "idle") {
    try {
      ms.playbackState = "none";
      ms.metadata = null;
      ms.setActionHandler("play", null);
      ms.setActionHandler("pause", null);
      ms.setActionHandler("stop", null);
    } catch {
      // Ignore browser MediaSession handler errors
    }
    return;
  }

  try {
    ms.playbackState = payload.status === "running" ? "playing" : "paused";

    if (typeof MediaMetadata !== "undefined") {
      ms.metadata = new MediaMetadata({
        title: payload.title,
        artist: payload.subtitle,
        album: "FOCUS OS",
        artwork: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      });
    }

    if (payload.durationSec > 0 && typeof ms.setPositionState === "function") {
      ms.setPositionState({
        duration: payload.durationSec,
        playbackRate: payload.status === "running" ? 1 : 0,
        position: Math.max(0, Math.min(payload.durationSec, payload.elapsedSec)),
      });
    }

    ms.setActionHandler("play", payload.onPlay);
    ms.setActionHandler("pause", payload.onPause);
    ms.setActionHandler("stop", payload.onStop);
  } catch {
    // Ignore unsupported MediaSession API calls
  }
}
