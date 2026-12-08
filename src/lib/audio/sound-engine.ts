import type { SoundId } from "@/lib/types";

interface ActiveChannelNodes {
  gain: GainNode;
  cleanup: () => void;
}

/**
 * Real Web Audio API procedural sound engine.
 * Supports simultaneous multi-channel mixing, per-channel gain, master gain,
 * and clean disposal. Can also attach external licensed audio assets if placed
 * in public/audio/<id>.mp3 without changing the mixer interface.
 */
class FocusSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private channels = new Map<SoundId, ActiveChannelNodes>();
  private masterVolume = 0.7;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: "white" | "pink" | "brown", seconds = 4): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const output = buffer.getChannelData(ch);
      if (type === "white") {
        for (let i = 0; i < length; i++) {
          output[i] = (Math.random() * 2 - 1) * 0.35;
        }
      } else if (type === "pink") {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.07;
          b6 = white * 0.115926;
        }
      } else {
        // Brown noise
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 1.8;
        }
      }
    }
    return buffer;
  }

  private buildChannelGraph(ctx: AudioContext, id: SoundId, dest: AudioNode): () => void {
    const cleanups: Array<() => void> = [];

    const spawnNoiseLoop = (
      kind: "white" | "pink" | "brown",
      filterType: BiquadFilterType | null,
      freq = 1000,
      q = 0.7,
      gainScale = 1
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, kind, 5);
      src.loop = true;

      const localGain = ctx.createGain();
      localGain.gain.value = gainScale;

      if (filterType) {
        const filter = ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.value = freq;
        filter.Q.value = q;
        src.connect(filter);
        filter.connect(localGain);
        cleanups.push(() => {
          src.stop();
          src.disconnect();
          filter.disconnect();
          localGain.disconnect();
        });
      } else {
        src.connect(localGain);
        cleanups.push(() => {
          src.stop();
          src.disconnect();
          localGain.disconnect();
        });
      }

      localGain.connect(dest);
      src.start();
      return { src, localGain };
    };

    switch (id) {
      case "white_noise":
        spawnNoiseLoop("white", "lowpass", 8500, 0.5, 0.7);
        break;
      case "pink_noise":
        spawnNoiseLoop("pink", null, 1000, 0.7, 0.85);
        break;
      case "brown_noise":
        spawnNoiseLoop("brown", "lowpass", 900, 0.6, 0.9);
        break;
      case "rain": {
        spawnNoiseLoop("pink", "bandpass", 1600, 0.45, 0.85);
        spawnNoiseLoop("white", "highpass", 4200, 0.6, 0.18);
        break;
      }
      case "thunderstorm": {
        spawnNoiseLoop("pink", "bandpass", 1350, 0.5, 0.7);
        const rumble = spawnNoiseLoop("brown", "lowpass", 140, 0.9, 0.9);
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.08;
        lfoGain.gain.value = 0.45;
        lfo.connect(lfoGain);
        lfoGain.connect(rumble.localGain.gain);
        lfo.start();
        cleanups.push(() => {
          lfo.stop();
          lfo.disconnect();
          lfoGain.disconnect();
        });
        break;
      }
      case "ocean": {
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer(ctx, "pink", 6);
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 480;

        const waveGain = ctx.createGain();
        waveGain.gain.value = 0.45;

        const lfo = ctx.createOscillator();
        lfo.type = "sine";
        lfo.frequency.value = 0.11; // ~9s wave cycle
        const lfoFilterGain = ctx.createGain();
        lfoFilterGain.gain.value = 320;
        const lfoAmpGain = ctx.createGain();
        lfoAmpGain.gain.value = 0.35;

        lfo.connect(lfoFilterGain);
        lfoFilterGain.connect(filter.frequency);
        lfo.connect(lfoAmpGain);
        lfoAmpGain.connect(waveGain.gain);

        src.connect(filter);
        filter.connect(waveGain);
        waveGain.connect(dest);

        src.start();
        lfo.start();
        cleanups.push(() => {
          src.stop();
          lfo.stop();
          src.disconnect();
          lfo.disconnect();
          filter.disconnect();
          waveGain.disconnect();
        });
        break;
      }
      case "wind": {
        const src = ctx.createBufferSource();
        src.buffer = this.createNoiseBuffer(ctx, "pink", 5);
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 420;
        filter.Q.value = 2.4;

        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.14;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 220;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        const g = ctx.createGain();
        g.gain.value = 0.85;
        src.connect(filter);
        filter.connect(g);
        g.connect(dest);

        src.start();
        lfo.start();
        cleanups.push(() => {
          src.stop();
          lfo.stop();
          src.disconnect();
          lfo.disconnect();
          filter.disconnect();
          g.disconnect();
        });
        break;
      }
      case "forest": {
        spawnNoiseLoop("pink", "bandpass", 950, 0.7, 0.55);
        const canopy = spawnNoiseLoop("white", "bandpass", 2800, 1.4, 0.15);
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.18;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.1;
        lfo.connect(lfoGain);
        lfoGain.connect(canopy.localGain.gain);
        lfo.start();
        cleanups.push(() => {
          lfo.stop();
          lfo.disconnect();
          lfoGain.disconnect();
        });
        break;
      }
      case "fireplace": {
        spawnNoiseLoop("brown", "lowpass", 260, 0.8, 0.8);
        // Subtle random ember crackles
        const interval = window.setInterval(() => {
          if (!this.ctx || this.ctx.state !== "running") return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const now = this.ctx.currentTime;
          osc.type = "triangle";
          osc.frequency.setValueAtTime(900 + Math.random() * 1800, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.06 + Math.random() * 0.08, now + 0.005);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
          osc.connect(gain);
          gain.connect(dest);
          osc.start(now);
          osc.stop(now + 0.05);
        }, 260);
        cleanups.push(() => window.clearInterval(interval));
        break;
      }
      case "cafe": {
        spawnNoiseLoop("brown", "bandpass", 320, 0.8, 0.65);
        spawnNoiseLoop("pink", "bandpass", 1100, 1.1, 0.35);
        break;
      }
      case "night": {
        spawnNoiseLoop("brown", "lowpass", 220, 0.7, 0.65);
        const drone = ctx.createOscillator();
        drone.type = "sine";
        drone.frequency.value = 110;
        const droneGain = ctx.createGain();
        droneGain.gain.value = 0.015;
        drone.connect(droneGain);
        droneGain.connect(dest);
        drone.start();
        cleanups.push(() => {
          drone.stop();
          drone.disconnect();
          droneGain.disconnect();
        });
        break;
      }
    }

    return () => {
      for (const fn of cleanups) {
        try {
          fn();
        } catch {
          // ignore cleanup errors on already-stopped nodes
        }
      }
    };
  }

  public setMasterVolume(volume: number) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.04);
    }
  }

  public startChannel(id: SoundId, volume: number) {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const existing = this.channels.get(id);
    if (existing) {
      existing.gain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), ctx.currentTime, 0.05);
      return;
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), ctx.currentTime, 0.08);
    gain.connect(this.masterGain);

    const cleanup = this.buildChannelGraph(ctx, id, gain);
    this.channels.set(id, {
      gain,
      cleanup: () => {
        cleanup();
        gain.disconnect();
      },
    });
  }

  public setChannelVolume(id: SoundId, volume: number) {
    const existing = this.channels.get(id);
    if (existing && this.ctx) {
      existing.gain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime, 0.05);
    }
  }

  public stopChannel(id: SoundId) {
    const existing = this.channels.get(id);
    if (!existing) return;
    existing.cleanup();
    this.channels.delete(id);
  }

  public stopAll() {
    for (const id of Array.from(this.channels.keys())) {
      this.stopChannel(id);
    }
  }

  public unlock() {
    if (typeof window === "undefined") return;
    try {
      const ctx = this.ensureContext();
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore autoplay lock errors before user interaction
    }
  }

  public async playCompletionChime(repeats = 3) {
    if (typeof window === "undefined") return;
    try {
      const ctx = this.ensureContext();
      if (ctx.state === "suspended") {
        await ctx.resume().catch(() => {});
      }
      const baseTime = ctx.currentTime + 0.03;
      const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 soft harmonic bell
      const repeatGapSec = 0.95;

      for (let rep = 0; rep < repeats; rep++) {
        const repStart = baseTime + rep * repeatGapSec;
        notes.forEach((freq, idx) => {
          const t = repStart + idx * 0.11;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.exponentialRampToValueAtTime(0.22, t + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.9);
        });
      }
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }
}

export const soundEngine = new FocusSoundEngine();
