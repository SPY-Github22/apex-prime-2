export type CharacterVoiceId = 'aura' | 'voss' | 'vance' | 'archon';

export interface VoiceProfile {
  oscType: OscillatorType;
  baseFreq: number;
  freqJitter: number;
  duration: number;
  volume: number;
}

export const CHARACTER_VOICE_PROFILES: Record<CharacterVoiceId, VoiceProfile> = {
  aura: {
    oscType: 'sine',
    baseFreq: 960,
    freqJitter: 280,
    duration: 0.038,
    volume: 0.12
  },
  voss: {
    oscType: 'sawtooth',
    baseFreq: 180,
    freqJitter: 60,
    duration: 0.05,
    volume: 0.08
  },
  vance: {
    oscType: 'triangle',
    baseFreq: 420,
    freqJitter: 90,
    duration: 0.042,
    volume: 0.1
  },
  archon: {
    oscType: 'square',
    baseFreq: 85,
    freqJitter: 35,
    duration: 0.07,
    volume: 0.14
  }
};

export class AudioSynthesizer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private lastBlipTime = 0;
  private blipThrottleMs = 45; // ms between voice blips to avoid acoustic clipping
  private lastLaserTime = 0;
  private lastBoostSoundTime = 0;
  private lastLowShieldTime = 0;

  constructor() {
    this.initContext();
  }

  private initContext(): void {
    if (typeof window === 'undefined') return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    } catch {
      // AudioContext unavailable or restricted in test/SSR environment
      this.ctx = null;
    }
  }

  public resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.7, this.ctx.currentTime);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public hasAudioContext(): boolean {
    return this.ctx !== null;
  }

  public playVoiceBlip(character: CharacterVoiceId): void {
    if (this.muted || !this.ctx || !this.masterGain) return;

    const now = performance.now();
    if (now - this.lastBlipTime < this.blipThrottleMs) {
      return;
    }
    this.lastBlipTime = now;

    this.resume();

    const profile = CHARACTER_VOICE_PROFILES[character] || CHARACTER_VOICE_PROFILES.aura;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = profile.oscType;

    // Add subtle frequency jitter for natural robotic inflection
    const freq = profile.baseFreq + (Math.random() - 0.5) * profile.freqJitter;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    // Dynamic envelope: instant attack, quick exponential decay
    const t = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(profile.volume, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + profile.duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + profile.duration + 0.01);
  }

  public playTransmissionChime(opening = true): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    this.resume();

    const t = this.ctx.currentTime;
    const freqs = opening ? [587.33, 880, 1174.66] : [1174.66, 880, 587.33]; // D5 - A5 - D6 chord

    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.06);

      const noteStart = t + idx * 0.06;
      gain.gain.setValueAtTime(0.001, noteStart);
      gain.gain.linearRampToValueAtTime(0.09, noteStart + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.16);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(noteStart);
      osc.stop(noteStart + 0.18);
    });
  }

  public playCinematicDrop(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    this.resume();

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    // Frequency drops from 140Hz down to sub-bass 40Hz
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.8);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.25, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 1.25);
  }

  /**
   * Procedural laser cannon shot sound.
   * Sweeps frequency rapidly downward from 1150Hz to 180Hz.
   * Features subtle stereo panning if StereoPannerNode is supported.
   */
  public playLaserShot(isLeftWing = false): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = performance.now();
    if (now - this.lastLaserTime < 50) return;
    this.lastLaserTime = now;
    this.resume();

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1150, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.08);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(575, t);
    osc2.frequency.exponentialRampToValueAtTime(120, t + 0.08);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);

    let outputNode: AudioNode = gain;
    if (typeof (this.ctx as any).createStereoPanner === 'function') {
      try {
        const panner = (this.ctx as any).createStereoPanner();
        panner.pan.setValueAtTime(isLeftWing ? -0.35 : 0.35, t);
        gain.connect(panner);
        outputNode = panner;
      } catch {
        // Fallback without panner
      }
    }

    osc.connect(gain);
    osc2.connect(gain);
    outputNode.connect(this.masterGain);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.1);
    osc2.stop(t + 0.1);
  }

  /**
   * Procedural asteroid shatter boom.
   * Sub-bass rumble + resonant fracture impact.
   */
  public playAsteroidExplosion(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    this.resume();

    const t = this.ctx.currentTime;
    const oscSub = this.ctx.createOscillator();
    const oscCrunch = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    oscSub.type = 'sine';
    oscSub.frequency.setValueAtTime(160, t);
    oscSub.frequency.exponentialRampToValueAtTime(32, t + 0.45);

    oscCrunch.type = 'triangle';
    oscCrunch.frequency.setValueAtTime(260, t);
    oscCrunch.frequency.exponentialRampToValueAtTime(45, t + 0.28);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.24, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);

    oscSub.connect(gain);
    oscCrunch.connect(gain);
    gain.connect(this.masterGain);

    oscSub.start(t);
    oscCrunch.start(t);
    oscSub.stop(t + 0.52);
    oscCrunch.stop(t + 0.52);
  }

  /**
   * Procedural drone / hostile explosion sound.
   * High-energy electronic zap followed by expanding low-end fireburst.
   */
  public playEnemyExplosion(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    this.resume();

    const t = this.ctx.currentTime;
    const oscZap = this.ctx.createOscillator();
    const oscBoom = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    oscZap.type = 'sawtooth';
    oscZap.frequency.setValueAtTime(840, t);
    oscZap.frequency.exponentialRampToValueAtTime(140, t + 0.12);

    oscBoom.type = 'sine';
    oscBoom.frequency.setValueAtTime(180, t);
    oscBoom.frequency.exponentialRampToValueAtTime(36, t + 0.6);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.26, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

    oscZap.connect(gain);
    oscBoom.connect(gain);
    gain.connect(this.masterGain);

    oscZap.start(t);
    oscBoom.start(t);
    oscZap.stop(t + 0.68);
    oscBoom.stop(t + 0.68);
  }

  /**
   * Procedural kinetic deflector shield impact ping.
   * High harmonic sine ping confirming deflector absorption.
   */
  public playShieldHit(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    this.resume();

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const oscHarmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(440, t + 0.18);

    oscHarmonic.type = 'sine';
    oscHarmonic.frequency.setValueAtTime(1320, t);
    oscHarmonic.frequency.exponentialRampToValueAtTime(660, t + 0.14);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

    osc.connect(gain);
    oscHarmonic.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    oscHarmonic.start(t);
    osc.stop(t + 0.24);
    oscHarmonic.stop(t + 0.24);
  }

  /**
   * Procedural thruster afterburner boost burst.
   * Resonant low-end whoosh triggered when afterburners engage.
   */
  public playThrusterBoost(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = performance.now();
    if (now - this.lastBoostSoundTime < 350) return;
    this.lastBoostSoundTime = now;
    this.resume();

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    // Frequency sweeps up as engines surge
    osc.frequency.setValueAtTime(65, t);
    osc.frequency.exponentialRampToValueAtTime(155, t + 0.25);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.4);
  }

  /**
   * Procedural docking tractor clamp confirmation sound.
   * Magnetic lock chime + hydraulic latch thud.
   */
  public playDockingClamp(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    this.resume();

    const t = this.ctx.currentTime;
    const oscChime = this.ctx.createOscillator();
    const oscClamp = this.ctx.createOscillator();
    const gainChime = this.ctx.createGain();
    const gainClamp = this.ctx.createGain();

    // High magnetic alignment chime
    oscChime.type = 'sine';
    oscChime.frequency.setValueAtTime(523.25, t); // C5
    oscChime.frequency.setValueAtTime(659.25, t + 0.08); // E5
    gainChime.gain.setValueAtTime(0.001, t);
    gainChime.gain.linearRampToValueAtTime(0.12, t + 0.02);
    gainChime.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);

    // Mechanical pneumatic clamp thud
    oscClamp.type = 'triangle';
    oscClamp.frequency.setValueAtTime(110, t + 0.12);
    oscClamp.frequency.exponentialRampToValueAtTime(40, t + 0.32);
    gainClamp.gain.setValueAtTime(0.001, t + 0.12);
    gainClamp.gain.linearRampToValueAtTime(0.22, t + 0.14);
    gainClamp.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);

    oscChime.connect(gainChime);
    gainChime.connect(this.masterGain);
    oscClamp.connect(gainClamp);
    gainClamp.connect(this.masterGain);

    oscChime.start(t);
    oscChime.stop(t + 0.38);
    oscClamp.start(t + 0.12);
    oscClamp.stop(t + 0.48);
  }

  /**
   * Procedural critical shield warning alarm.
   * Two-tone urgent emergency alert.
   */
  public playLowShieldWarning(): void {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = performance.now();
    if (now - this.lastLowShieldTime < 1800) return;
    this.lastLowShieldTime = now;
    this.resume();

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(740, t);
    osc.frequency.setValueAtTime(580, t + 0.12);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.3);
  }
}
