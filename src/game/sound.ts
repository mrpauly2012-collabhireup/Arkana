class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterBus: AudioNode | null = null;
  private lastPlayAt: Record<string, number> = {};
  enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      // Master dynamics limiter prevents distortion when many combat hits overlap at 2x/3x speed
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 14;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.12;
      comp.connect(this.ctx.destination);
      this.masterBus = comp;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private allowRate(key: string, minIntervalMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastPlayAt[key] ?? 0;
    if (now - prev < minIntervalMs) return false;
    this.lastPlayAt[key] = now;
    return true;
  }

  private jitter(base: number, pct = 0.055): number {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  playClick() {
    this.tone(520, 680, 0.055, 'triangle', 0.075);
  }

  playDraftPick() {
    this.tone(440, 660, 0.09, 'triangle', 0.1);
    setTimeout(() => this.tone(660, 880, 0.12, 'sine', 0.095), 65);
  }

  playUnitPop(stepIndex = 0) {
    const base = 380 + Math.min(stepIndex, 10) * 34;
    this.tone(base * 0.85, base * 1.45, 0.085, 'triangle', 0.1);
    setTimeout(() => this.tone(base * 1.25, base * 1.6, 0.06, 'sine', 0.065), 35);
  }

  playEvolve(stepIndex = 0) {
    const base = 460 + Math.min(stepIndex, 8) * 38;
    this.tone(base, base * 1.5, 0.14, 'triangle', 0.1);
    setTimeout(() => this.tone(base * 1.5, base * 2.0, 0.16, 'sine', 0.095), 55);
  }

  playCountdown(isFight: boolean, step?: 3 | 2 | 1) {
    if (isFight) {
      // Deep battle impact boom + energetic fantasy brass-like fanfare triad
      this.tone(135, 52, 0.24, 'triangle', 0.15);
      this.tone(523.25, 659.25, 0.16, 'sawtooth', 0.085);
      setTimeout(() => this.tone(659.25, 783.99, 0.18, 'sawtooth', 0.095), 55);
      setTimeout(() => this.tone(783.99, 1046.5, 0.3, 'triangle', 0.125), 110);
    } else {
      // Rising tension chime + crisp war-drum impact per 3 -> 2 -> 1
      const freq = step === 1 ? 523.25 : step === 2 ? 440 : 369.99;
      this.tone(150, 68, 0.11, 'triangle', 0.115);
      this.tone(freq, freq * 1.04, 0.14, 'triangle', 0.105);
    }
  }

  playCombat(kind: 'melee' | 'ranged' | 'magic' | 'heal' | 'ability' | 'death') {
    if (!this.allowRate(`combat_${kind}`, 48)) return;
    switch (kind) {
      case 'melee':
        this.tone(this.jitter(210), this.jitter(115), 0.055, 'sawtooth', 0.042);
        break;
      case 'ranged':
        this.tone(this.jitter(640), this.jitter(380), 0.048, 'triangle', 0.036);
        break;
      case 'magic':
        this.tone(this.jitter(360), this.jitter(720), 0.085, 'sine', 0.045);
        break;
      case 'heal':
        this.tone(this.jitter(580), this.jitter(880), 0.095, 'sine', 0.045);
        break;
      case 'ability':
        this.tone(this.jitter(310), this.jitter(620), 0.11, 'triangle', 0.06);
        break;
      case 'death':
        this.tone(this.jitter(235), this.jitter(88), 0.105, 'square', 0.036);
        break;
    }
  }

  playCrit() {
    if (!this.allowRate('crit', 110)) return;
    this.tone(this.jitter(780), this.jitter(1180), 0.08, 'triangle', 0.065);
    setTimeout(() => this.tone(this.jitter(1040), this.jitter(1420), 0.065, 'sine', 0.045), 25);
  }

  playTelegraphWarn() {
    if (!this.allowRate('telegraph', 450)) return;
    this.tone(260, 420, 0.14, 'triangle', 0.085);
    setTimeout(() => this.tone(340, 520, 0.12, 'sine', 0.075), 110);
  }

  playBossPhase() {
    if (!this.allowRate('boss_phase', 600)) return;
    this.tone(140, 62, 0.28, 'sawtooth', 0.11);
    setTimeout(() => this.tone(220, 330, 0.22, 'triangle', 0.1), 80);
  }

  playBossEnrage() {
    if (!this.allowRate('boss_enrage', 800)) return;
    this.tone(130, 56, 0.34, 'sawtooth', 0.125);
    setTimeout(() => this.tone(293.66, 220, 0.26, 'sawtooth', 0.1), 90);
    setTimeout(() => this.tone(440, 311.13, 0.28, 'triangle', 0.095), 180);
  }

  playVictory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      setTimeout(() => this.tone(n, n * 1.02, 0.18, 'triangle', 0.105), i * 110);
    });
  }

  playDefeat() {
    const notes = [392, 349, 294, 247];
    notes.forEach((n, i) => {
      setTimeout(() => this.tone(n, n * 0.96, 0.2, 'sawtooth', 0.075), i * 130);
    });
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterBus ?? ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }
}

export const sound = new SoundEngine();
