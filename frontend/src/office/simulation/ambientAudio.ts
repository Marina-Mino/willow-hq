import type { LightingMood } from '../atmosphere/GoldenSunsetAtmosphere';

/**
 * Optional muteable Web Audio API ambient office & golden-sunset soundscape.
 * - Starts muted by default (respects browser autoplay policies).
 * - Zero external audio file fetches (100% procedural synthesis).
 * - Layers warm soft room-tone air, subtle distant keyboard/cafe texture,
 *   and gentle golden-hour harmonic chimes.
 */
class AmbientOfficeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private clickTimer: number | null = null;
  private chimeTimer: number | null = null;
  private enabled = false;
  private volume = 0.65;
  private mood: LightingMood = 'sunset';

  getVolume(): number {
    return this.volume;
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.enabled && this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        Math.max(0.0001, this.volume * 0.52),
        this.ctx.currentTime,
        0.05,
      );
    }
  }

  setEnabled(enabled: boolean, mood: LightingMood): void {
    this.mood = mood;
    if (enabled === this.enabled) return;
    this.enabled = enabled;

    if (enabled) {
      this.start();
    } else {
      this.stop();
    }
  }

  setMood(mood: LightingMood): void {
    this.mood = mood;
    if (this.noiseFilter && this.ctx) {
      // Slightly warmer low-pass contour during Golden Sunset vs brighter daylight air
      const targetFreq = mood === 'sunset' ? 320 : 480;
      this.noiseFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.5);
    }
  }

  private start(): void {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const master = this.ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume * 0.52), now + 0.65);
    master.connect(this.ctx.destination);
    this.masterGain = master;

    // 1. Soft warm room-tone air (gentle filtered pink-brown noise)
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.028 * white) / 1.028;
      data[i] = lastOut * 2.2;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.mood === 'sunset' ? 320 : 480, now);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.11, now);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(now);

    this.noiseSource = noise;
    this.noiseFilter = filter;

    // 2. Occasional ultra-gentle distant office keyboard tap / coffee cup clink
    this.scheduleOfficeMicroSound();

    // 3. Soft cozy pentatonic sunset chime / warm acoustic pad notes
    this.scheduleHarmonicSwell();
  }

  private scheduleOfficeMicroSound(): void {
    if (!this.enabled) return;
    const delayMs = 2400 + Math.random() * 4200;
    this.clickTimer = window.setTimeout(() => {
      if (!this.enabled || !this.ctx || !this.masterGain) return;
      const burstCount = 2 + Math.floor(Math.random() * 4);
      const baseTime = this.ctx.currentTime;

      for (let i = 0; i < burstCount; i += 1) {
        const t = baseTime + i * (0.09 + Math.random() * 0.08);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(700 + Math.random() * 550, t);
        osc.frequency.exponentialRampToValueAtTime(220, t + 0.025);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.022, t + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.04);
      }

      this.scheduleOfficeMicroSound();
    }, delayMs);
  }

  private scheduleHarmonicSwell(): void {
    if (!this.enabled) return;
    const delayMs = 4200 + Math.random() * 5200;
    this.chimeTimer = window.setTimeout(() => {
      if (!this.enabled || !this.ctx || !this.masterGain) return;
      // Cozy Cmaj9 pentatonic frequencies (warm & calm sunset ambiance)
      const sunsetNotes = [261.63, 293.66, 329.63, 392.0, 493.88, 523.25];
      const dayNotes = [329.63, 392.0, 440.0, 523.25, 587.33];
      const pool = this.mood === 'sunset' ? sunsetNotes : dayNotes;
      const freq = pool[Math.floor(Math.random() * pool.length)];

      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.042, t + 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 3.3);

      this.scheduleHarmonicSwell();
    }, delayMs);
  }

  private stop(): void {
    if (this.clickTimer !== null) {
      window.clearTimeout(this.clickTimer);
      this.clickTimer = null;
    }
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      const oldMaster = this.masterGain;
      const oldNoise = this.noiseSource;
      oldMaster.gain.cancelScheduledValues(now);
      oldMaster.gain.setValueAtTime(Math.max(0.0001, oldMaster.gain.value), now);
      oldMaster.gain.linearRampToValueAtTime(0.0001, now + 0.3);

      window.setTimeout(() => {
        try {
          oldNoise?.stop();
          oldNoise?.disconnect();
          oldMaster.disconnect();
        } catch {
          // Ignore already stopped Web Audio nodes
        }
      }, 360);
    }

    this.masterGain = null;
    this.noiseSource = null;
    this.noiseFilter = null;
  }
}

export const ambientAudioEngine = new AmbientOfficeAudioEngine();
