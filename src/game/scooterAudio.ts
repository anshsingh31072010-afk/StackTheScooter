import { CargoDef } from './scooterTypes';

export class ScooterAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private muted = false;
  private unlocked = false;

  unlock() {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.36;
      this.master.connect(this.ctx.destination);

      // Cute vintage scooter putt-putt engine loop
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 54;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 185;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(lp);
      lp.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOsc.start();

      this.unlocked = true;
    } catch {
      // Ignore on restricted environments
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.36, this.ctx.currentTime, 0.05);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  updateEngine(active: boolean, speedRatio: number) {
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    const now = this.ctx.currentTime;
    const targetGain = active ? 0.065 + speedRatio * 0.075 : 0;
    const targetFreq = 52 + speedRatio * 84 + Math.sin(now * 28) * (active ? 3.5 : 0);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.08);
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
  }

  playDrop(soundType: CargoDef['soundType']) {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;

    if (soundType === 'honk') {
      // Brass tuba BWOMP!
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(118, now);
      o.frequency.exponentialRampToValueAtTime(92, now + 0.24);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 460;
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      o.connect(lp);
      lp.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.3);
      return;
    }

    if (soundType === 'cluck') {
      [0, 0.09].forEach((off) => {
        if (!this.ctx || !this.master) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(640, now + off);
        o.frequency.exponentialRampToValueAtTime(980, now + off + 0.05);
        g.gain.setValueAtTime(0.22, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.08);
        o.connect(g);
        g.connect(this.master);
        o.start(now + off);
        o.stop(now + off + 0.09);
      });
      return;
    }

    if (soundType === 'bark') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(340, now);
      o.frequency.exponentialRampToValueAtTime(210, now + 0.11);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 950;
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      o.connect(lp);
      lp.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.14);
      return;
    }

    if (soundType === 'boing' || soundType === 'squish') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(soundType === 'boing' ? 190 : 260, now);
      o.frequency.exponentialRampToValueAtTime(soundType === 'boing' ? 420 : 120, now + 0.14);
      g.gain.setValueAtTime(0.26, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.2);
      return;
    }

    if (soundType === 'voice') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(260, now);
      o.frequency.exponentialRampToValueAtTime(390, now + 0.08);
      o.frequency.exponentialRampToValueAtTime(290, now + 0.18);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.21);
      return;
    }

    // Default wood/metal thud
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = soundType === 'metal' ? 'square' : 'triangle';
    o.frequency.setValueAtTime(soundType === 'metal' ? 280 : 165, now);
    o.frequency.exponentialRampToValueAtTime(52, now + 0.12);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    o.connect(g);
    g.connect(this.master);
    o.start(now);
    o.stop(now + 0.15);
  }

  playHorn() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    // Cute dual-tone Vespa beep-beep!
    [0, 0.16].forEach((offset) => {
      [494, 622].forEach((freq) => {
        if (!this.ctx || !this.master) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(freq, now + offset);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'bandpass';
        lp.frequency.value = 1100;
        lp.Q.value = 1.2;
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(0.14, now + offset + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
        o.connect(lp);
        lp.connect(g);
        g.connect(this.master);
        o.start(now + offset);
        o.stop(now + offset + 0.12);
      });
    });
  }

  playCoin(combo = 0) {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const pitchBoost = Math.pow(1.06, Math.min(8, combo));
    [987 * pitchBoost, 1318 * pitchBoost].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + i * 0.055);
      g.gain.setValueAtTime(0.18, now + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.22);
      o.connect(g);
      g.connect(this.master);
      o.start(now + i * 0.055);
      o.stop(now + i * 0.055 + 0.24);
    });
  }

  playPerfect(streak = 1) {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const mult = Math.pow(1.055, Math.min(6, streak - 1));
    [659.25 * mult, 880 * mult, 1174.66 * mult].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const start = now + i * 0.045;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.2, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      o.connect(g);
      g.connect(this.master);
      o.start(start);
      o.stop(start + 0.3);
    });
  }

  playBoost() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(160, now);
    o.frequency.exponentialRampToValueAtTime(520, now + 0.28);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, now);
    lp.frequency.exponentialRampToValueAtTime(2200, now + 0.28);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    o.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    o.start(now);
    o.stop(now + 0.38);
  }

  playJump() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(220, now);
    o.frequency.exponentialRampToValueAtTime(640, now + 0.2);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    o.connect(g);
    g.connect(this.master);
    o.start(now);
    o.stop(now + 0.25);
  }

  playUnlock() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const start = now + i * 0.08;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.22, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      o.connect(g);
      g.connect(this.master);
      o.start(start);
      o.stop(start + 0.44);
    });
  }

  playSlip() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(760, now);
    o.frequency.exponentialRampToValueAtTime(220, now + 0.14);
    o.frequency.exponentialRampToValueAtTime(920, now + 0.28);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    o.connect(g);
    g.connect(this.master);
    o.start(now);
    o.stop(now + 0.34);
  }

  playMeow() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(540, now);
    o.frequency.exponentialRampToValueAtTime(860, now + 0.09);
    o.frequency.exponentialRampToValueAtTime(420, now + 0.28);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    o.connect(g);
    g.connect(this.master);
    o.start(now);
    o.stop(now + 0.34);
  }

  playClatter() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    [320, 440, 260].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const t = now + i * 0.04;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 0.65, t + 0.05);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1200;
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      o.connect(lp);
      lp.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.08);
    });
  }

  playBump() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(115, now);
    o.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    o.connect(g);
    g.connect(this.master);
    o.start(now);
    o.stop(now + 0.18);
  }

  playCrash() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.35);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1200, now);
    lp.frequency.exponentialRampToValueAtTime(180, now + 0.35);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  playVictory() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx || !this.master) return;
      const start = now + i * 0.095;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.22, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      o.connect(g);
      g.connect(this.master);
      o.start(start);
      o.stop(start + 0.46);
    });
  }

  dispose() {
    try {
      this.engineOsc?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.unlocked = false;
  }
}
