import type { SoundCommand } from "../types/bamboo";

class BambooSoundPlayer {
  private ctx: AudioContext | null = null;
  private activeNodes: AudioNode[] = [];

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private mapWave(instrument: string): OscillatorType {
    switch (instrument) {
      case "sin":
        return "sine";
      case "vuông":
        return "square";
      case "tam_giác":
        return "triangle";
      case "răng_cưa":
        return "sawtooth";
      case "piano":
      default:
        return "triangle";
    }
  }

  private scheduleTone(
    ctx: AudioContext,
    startTime: number,
    instrument: string,
    freq: number,
    duration: number,
    gainPeak = 0.2,
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = this.mapWave(instrument);
    osc.frequency.setValueAtTime(freq, startTime);

    // ADSR mượt để tránh tiếng tách
    const attack = Math.min(0.018, duration * 0.2);
    const release = Math.min(0.06, duration * 0.35);
    const sustainEnd = Math.max(startTime + attack, startTime + duration - release);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.02, gainPeak * 0.65),
      sustainEnd,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
    this.activeNodes.push(osc);
  }

  private scheduleEffect(ctx: AudioContext, startTime: number, name: string) {
    switch (name) {
      case "ăn_điểm":
        this.scheduleTone(ctx, startTime, "sin", 659.25, 0.08, 0.22);
        this.scheduleTone(ctx, startTime + 0.07, "sin", 880.0, 0.14, 0.22);
        break;
      case "nhảy": {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(220, startTime);
        osc.frequency.exponentialRampToValueAtTime(560, startTime + 0.14);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.2, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.17);
        this.activeNodes.push(osc);
        break;
      }
      case "thắng":
        this.scheduleTone(ctx, startTime, "piano", 523.25, 0.12, 0.2);
        this.scheduleTone(ctx, startTime + 0.12, "piano", 659.25, 0.12, 0.2);
        this.scheduleTone(ctx, startTime + 0.24, "piano", 783.99, 0.12, 0.2);
        this.scheduleTone(ctx, startTime + 0.36, "piano", 1046.5, 0.28, 0.22);
        break;
      case "thua":
        this.scheduleTone(ctx, startTime, "răng_cưa", 330, 0.16, 0.14);
        this.scheduleTone(ctx, startTime + 0.16, "răng_cưa", 261.63, 0.18, 0.14);
        this.scheduleTone(ctx, startTime + 0.34, "răng_cưa", 196.0, 0.32, 0.14);
        break;
    }
  }

  playSequence(commands: SoundCommand[], muted: boolean) {
    if (muted || commands.length === 0) return;
    const ctx = this.getContext();
    if (!ctx) return;

    let cursor = ctx.currentTime + 0.02;
    for (const cmd of commands) {
      if (cmd.type === "tone") {
        this.scheduleTone(ctx, cursor, cmd.instrument, cmd.freq, cmd.duration);
        cursor += cmd.duration;
      } else if (cmd.type === "rest") {
        cursor += cmd.duration;
      } else if (cmd.type === "effect") {
        this.scheduleEffect(ctx, ctx.currentTime + 0.01, cmd.name);
      }
    }
  }

  stopAll() {
    for (const node of this.activeNodes) {
      try {
        if ("stop" in node && typeof (node as OscillatorNode).stop === "function") {
          (node as OscillatorNode).stop();
        }
      } catch {
        // Bỏ qua nếu node đã dừng
      }
    }
    this.activeNodes = [];
  }
}

export const soundPlayer = new BambooSoundPlayer();
