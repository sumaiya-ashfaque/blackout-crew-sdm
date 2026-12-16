export type SfxKind =
  | "fuse_pickup"
  | "fuse_install"
  | "substation_restored"
  | "breaker_locked"
  | "player_stunned"
  | "ping"
  | "surge"
  | "victory"
  | "defeat";

export class ProceduralSfx {
  private ctx: AudioContext | null = null;
  private muted = false;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(mute: boolean): void {
    this.muted = mute;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number,
    delaySec = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  play(kind: SfxKind): void {
    if (this.muted) return;
    switch (kind) {
      case "fuse_pickup":
        this.playTone(440, 660, 0.12, "triangle", 0.14);
        break;
      case "fuse_install":
        this.playTone(320, 520, 0.16, "sawtooth", 0.12);
        this.playTone(520, 780, 0.14, "triangle", 0.12, 0.08);
        break;
      case "substation_restored":
        this.playTone(392, 392, 0.16, "triangle", 0.15, 0);
        this.playTone(523.25, 523.25, 0.18, "triangle", 0.15, 0.1);
        this.playTone(659.25, 783.99, 0.28, "sine", 0.16, 0.2);
        break;
      case "breaker_locked":
        this.playTone(261.63, 523.25, 0.2, "square", 0.1, 0);
        this.playTone(523.25, 1046.5, 0.3, "triangle", 0.15, 0.12);
        break;
      case "player_stunned":
        this.playTone(210, 72, 0.28, "sawtooth", 0.16);
        break;
      case "ping":
        this.playTone(880, 1180, 0.14, "sine", 0.12);
        break;
      case "surge":
        this.playTone(150, 95, 0.45, "sawtooth", 0.12);
        this.playTone(300, 190, 0.4, "triangle", 0.08, 0.08);
        break;
      case "victory":
        this.playTone(523.25, 523.25, 0.2, "triangle", 0.15, 0);
        this.playTone(659.25, 659.25, 0.2, "triangle", 0.15, 0.15);
        this.playTone(783.99, 783.99, 0.22, "triangle", 0.15, 0.3);
        this.playTone(1046.5, 1046.5, 0.45, "sine", 0.18, 0.45);
        break;
      case "defeat":
        this.playTone(293.66, 220, 0.3, "sawtooth", 0.14, 0);
        this.playTone(220, 130.81, 0.5, "sawtooth", 0.14, 0.24);
        break;
    }
  }
}
