import type { LightingMood } from '../atmosphere/GoldenSunsetAtmosphere';
import type { CharacterAnimation, CharacterSilhouette } from '../characters/characterTypes';

export type FootstepSurface = 'wood' | 'stone' | 'garden';

type SampleKey = 'uiClick' | 'uiPopOpen' | 'uiPopClose' | 'uiWhoosh' | 'charHi';

const SAMPLE_URLS: Record<SampleKey, string> = {
  uiClick: '/sfx/ui-click.mp3',
  uiPopOpen: '/sfx/ui-pop-open.mp3',
  uiPopClose: '/sfx/ui-pop-close.mp3',
  uiWhoosh: '/sfx/ui-whoosh.mp3',
  charHi: '/sfx/char-hi.mp3',
};

/**
 * Hybrid Sample + Procedural Cozy Game Sound Effects Engine for Willow Headquarters:
 * - Preloads & decodes the user's real Adopt-Me UI click/pop/whoosh clips and character "Hi!" clip
 *   into Web Audio AudioBuffers for zero-latency polyphonic playback with natural pitch variation.
 * - Adds rounded, tactile procedural cozy SFX for character emotes (laugh, cheer, talk, think,
 *   confused, error, coffee, typing, tired), surface-aware footsteps, chair sit/stand, glass elevator
 *   call & arrival ding, mode switches, sunset/daylight chimes, and Places room teleports.
 */
class OfficeSfxEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private buffers = new Map<SampleKey, AudioBuffer>();
  private loadingPromise: Promise<void> | null = null;
  private enabled = true;
  private lastHiAt = 0;

  isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? 0.72 : 0.0001, this.ctx.currentTime, 0.02);
    }
  }

  /**
   * Unlocks the browser AudioContext on the first user gesture and preloads all 5 real MP3 SFX buffers.
   */
  warmUp(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.loadingPromise) {
      this.loadingPromise = this.preloadAllSamples(ctx);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.72 : 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (!this.loadingPromise) {
      this.loadingPromise = this.preloadAllSamples(this.ctx);
    }
    return this.ctx;
  }

  private async preloadAllSamples(ctx: AudioContext): Promise<void> {
    const entries = Object.entries(SAMPLE_URLS) as Array<[SampleKey, string]>;
    await Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arr.slice(0));
          this.buffers.set(key, decoded);
        } catch {
          // Graceful fallback to procedural SFX if sample fetch is unavailable
        }
      }),
    );
  }

  private playBuffer(
    key: SampleKey,
    volume = 0.75,
    playbackRate = 1.0,
    jitter = 0.025,
  ): boolean {
    if (!this.enabled) return false;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    const buffer = this.buffers.get(key);
    if (!buffer) return false;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const rateJitter = jitter > 0 ? 1 + (Math.random() * 2 - 1) * jitter : 1;
    src.playbackRate.value = Math.max(0.55, Math.min(1.65, playbackRate * rateJitter));

    const gain = ctx.createGain();
    gain.gain.value = volume;

    src.connect(gain);
    gain.connect(this.masterGain);
    src.start(ctx.currentTime);
    return true;
  }

  private playTone(opts: {
    freqStart: number;
    freqEnd?: number;
    duration: number;
    delay?: number;
    volume?: number;
    type?: OscillatorType;
  }): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(opts.freqStart, now);
    if (opts.freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + opts.duration);
    }

    const peak = opts.volume ?? 0.22;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.014, opts.duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + opts.duration + 0.02);
  }

  private playNoiseBurst(opts: {
    duration: number;
    delay?: number;
    volume?: number;
    filterFreq: number;
    filterType?: BiquadFilterType;
    q?: number;
  }): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const len = Math.max(1, Math.floor(ctx.sampleRate * opts.duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = Math.random() * 2 - 1;
    }

    const now = ctx.currentTime + (opts.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType ?? 'bandpass';
    filter.frequency.setValueAtTime(opts.filterFreq, now);
    filter.Q.setValueAtTime(opts.q ?? 1.8, now);

    const gain = ctx.createGain();
    const peak = opts.volume ?? 0.14;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + opts.duration + 0.02);
  }

  // =========================================================================
  // 1. REAL EXTRACTED ADOPT-ME UI SOUND EFFECTS
  // =========================================================================

  /** Crisp tactile soft-click for tabs, floor switches, toggles, and category icons. */
  playUiClick(): void {
    if (!this.playBuffer('uiClick', 0.72, 1.0, 0.035)) {
      this.playTone({ freqStart: 760, freqEnd: 520, duration: 0.065, volume: 0.18, type: 'triangle' });
    }
  }

  /** Juicy bubbly upward pop for selecting rooms/desks, opening details, and affirmative actions. */
  playUiPopOpen(): void {
    if (!this.playBuffer('uiPopOpen', 0.72, 1.0, 0.03)) {
      this.playTone({ freqStart: 420, freqEnd: 880, duration: 0.1, volume: 0.2, type: 'sine' });
    }
  }

  /** Snappy bubbly downward pop for red X close buttons, collapsing popups, and Escape. */
  playUiPopClose(): void {
    if (!this.playBuffer('uiPopClose', 0.68, 1.0, 0.03)) {
      this.playTone({ freqStart: 620, freqEnd: 320, duration: 0.095, volume: 0.18, type: 'sine' });
    }
  }

  /** Playful paper/card drawer whoosh for Places/Staff modals and the pink Side Menu hide/show tab. */
  playUiWhoosh(opening = true): void {
    if (!this.playBuffer('uiWhoosh', 0.76, opening ? 1.04 : 0.92, 0.025)) {
      this.playNoiseBurst({ duration: 0.16, volume: 0.12, filterFreq: opening ? 1200 : 780 });
    }
  }

  // =========================================================================
  // 2. CHARACTER VOICE & EMOTE SOUND EFFECTS (INCLUDING REAL "HI!" CLIP!)
  // =========================================================================

  /**
   * Plays the real cheerful "Hi!" voice clip, subtly pitched per character silhouette so
   * feminine and masculine HQ characters feel distinct and adorable.
   */
  playCharacterHi(voice: CharacterSilhouette = 'feminine', pitchShift = 0): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHiAt < 240) return;
    this.lastHiAt = nowMs;

    const baseRate = voice === 'feminine' ? 1.03 : 0.81;
    if (!this.playBuffer('charHi', 0.78, baseRate + pitchShift, 0.03)) {
      // Cute dual-syllable rising greeting chime fallback before MP3 finishes decoding
      this.playTone({ freqStart: baseRate * 540, freqEnd: baseRate * 780, duration: 0.14, volume: 0.2 });
    }
  }

  /** Playful bouncy giggle arpeggio for the Laugh emote. */
  playCharacterLaugh(voice: CharacterSilhouette = 'feminine'): void {
    const mult = voice === 'feminine' ? 1.12 : 0.84;
    [520, 640, 580, 720].forEach((freq, i) => {
      this.playTone({
        freqStart: freq * mult,
        freqEnd: freq * mult * 1.12,
        duration: 0.08,
        delay: i * 0.075,
        volume: 0.16,
        type: 'triangle',
      });
    });
  }

  /** Sparkling celebratory major-triad fanfare chime for the Cheer emote. */
  playCharacterCelebrate(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone({
        freqStart: f,
        duration: i === notes.length - 1 ? 0.34 : 0.13,
        delay: i * 0.065,
        volume: i === notes.length - 1 ? 0.2 : 0.16,
        type: 'sine',
      });
    });
  }

  /** Curious soft two-note rising wooden pulse for Think emote. */
  playCharacterThink(): void {
    this.playTone({ freqStart: 392, freqEnd: 415, duration: 0.12, volume: 0.16, type: 'triangle' });
    this.playTone({
      freqStart: 466,
      freqEnd: 523,
      duration: 0.18,
      delay: 0.11,
      volume: 0.17,
      type: 'sine',
    });
  }

  /** Wobbly cartoon "huh?" pitch bend for Confused emote. */
  playCharacterConfused(): void {
    this.playTone({ freqStart: 420, freqEnd: 290, duration: 0.12, volume: 0.17, type: 'triangle' });
    this.playTone({
      freqStart: 300,
      freqEnd: 510,
      duration: 0.16,
      delay: 0.1,
      volume: 0.17,
      type: 'triangle',
    });
  }

  /** Gentle cartoon low double-boop for Error / Frustrated emote. */
  playCharacterError(): void {
    this.playTone({ freqStart: 255, freqEnd: 215, duration: 0.12, volume: 0.17, type: 'triangle' });
    this.playTone({
      freqStart: 205,
      freqEnd: 165,
      duration: 0.16,
      delay: 0.12,
      volume: 0.18,
      type: 'triangle',
    });
  }

  /** Cozy ceramic mug clink + gentle warm sip chime for Coffee Break emote. */
  playCharacterCoffee(): void {
    this.playTone({ freqStart: 1960, freqEnd: 1840, duration: 0.09, volume: 0.12, type: 'sine' });
    this.playTone({ freqStart: 2780, duration: 0.06, delay: 0.01, volume: 0.07, type: 'sine' });
    this.playTone({
      freqStart: 587,
      freqEnd: 659,
      duration: 0.15,
      delay: 0.12,
      volume: 0.13,
      type: 'sine',
    });
  }

  /** Adorable Animal-Crossing / Adopt-Me 3-syllable vocal chirp for Talk emote. */
  playCharacterTalk(voice: CharacterSilhouette = 'feminine'): void {
    const base = voice === 'feminine' ? 560 : 380;
    const ratios = [1.0, 1.18, 0.94];
    ratios.forEach((r, i) => {
      this.playTone({
        freqStart: base * r,
        freqEnd: base * r * 1.15,
        duration: 0.075,
        delay: i * 0.085,
        volume: 0.15,
        type: 'triangle',
      });
    });
  }

  /** Gentle sleepy descending sigh for Tired emote. */
  playCharacterTired(): void {
    this.playTone({ freqStart: 440, freqEnd: 275, duration: 0.34, volume: 0.15, type: 'sine' });
  }

  /** Subtle crisp mechanical keyboard clack burst for Type emote. */
  playCharacterTyping(): void {
    [0, 0.065, 0.13, 0.21].forEach((d, idx) => {
      this.playNoiseBurst({
        duration: 0.025,
        delay: d,
        volume: 0.11,
        filterFreq: 2100 + idx * 240,
        q: 2.8,
      });
    });
  }

  /** Dispatches the right cozy character sound effect for any CharacterAnimation preview! */
  playCharacterAnimationSfx(
    animation: CharacterAnimation | null,
    voice: CharacterSilhouette = 'feminine',
  ): void {
    if (!animation) {
      this.playUiClick();
      return;
    }
    switch (animation) {
      case 'waving':
        this.playCharacterHi(voice);
        break;
      case 'laughing':
        this.playCharacterLaugh(voice);
        break;
      case 'celebrating':
        this.playCharacterCelebrate();
        break;
      case 'thinking':
        this.playCharacterThink();
        break;
      case 'confused':
        this.playCharacterConfused();
        break;
      case 'frustrated':
        this.playCharacterError();
        break;
      case 'break':
        this.playCharacterCoffee();
        break;
      case 'talking':
      case 'gesturing':
        this.playCharacterTalk(voice);
        break;
      case 'tired':
        this.playCharacterTired();
        break;
      case 'typing':
        this.playCharacterTyping();
        break;
      case 'walking':
        this.playFootstep('wood');
        window.setTimeout(() => this.playFootstep('wood'), 160);
        break;
      default:
        this.playUiClick();
    }
  }

  // =========================================================================
  // 3. COZY EXPLORATION, FURNITURE & HEADQUARTERS WORLD SOUND EFFECTS
  // =========================================================================

  /** Subtle surface-aware footstep tap synced to the walking gait in Exploration Mode. */
  playFootstep(surface: FootstepSurface = 'wood'): void {
    if (!this.enabled) return;
    if (surface === 'garden') {
      this.playNoiseBurst({
        duration: 0.048,
        volume: 0.075,
        filterFreq: 1350 + Math.random() * 280,
        q: 1.1,
      });
      return;
    }
    if (surface === 'stone') {
      this.playNoiseBurst({
        duration: 0.032,
        volume: 0.085,
        filterFreq: 1850 + Math.random() * 350,
        q: 2.6,
      });
      this.playTone({
        freqStart: 250 + Math.random() * 40,
        freqEnd: 130,
        duration: 0.035,
        volume: 0.06,
        type: 'triangle',
      });
      return;
    }
    // Warm polished oak hardwood tap
    this.playTone({
      freqStart: 195 + Math.random() * 35,
      freqEnd: 95,
      duration: 0.045,
      volume: 0.095,
      type: 'triangle',
    });
    this.playNoiseBurst({
      duration: 0.025,
      volume: 0.05,
      filterFreq: 950 + Math.random() * 220,
      q: 2.0,
    });
  }

  /** Cozy cushioned poof-bounce when sitting in the CEO Executive Chair or any HQ chair/sofa. */
  playSitDown(): void {
    this.playTone({ freqStart: 170, freqEnd: 115, duration: 0.11, volume: 0.18, type: 'sine' });
    this.playBuffer('uiPopOpen', 0.45, 0.96, 0.02);
  }

  /** Light breezy upward hop when standing up from a chair. */
  playStandUp(): void {
    this.playTone({ freqStart: 260, freqEnd: 460, duration: 0.09, volume: 0.14, type: 'sine' });
    this.playNoiseBurst({ duration: 0.06, volume: 0.055, filterFreq: 1100, q: 1.2 });
  }

  /** Tactile elevator floor call press chime. */
  playElevatorCall(): void {
    this.playUiClick();
    this.playTone({ freqStart: 880, duration: 0.13, delay: 0.03, volume: 0.13, type: 'sine' });
  }

  /** Iconic bright two-tone panoramic glass elevator arrival DING-DONG! */
  playElevatorArrive(): void {
    this.playTone({ freqStart: 1318.5, duration: 0.42, volume: 0.18, type: 'sine' });
    this.playTone({ freqStart: 2637.0, duration: 0.24, volume: 0.05, type: 'sine' });
    this.playTone({ freqStart: 1046.5, duration: 0.56, delay: 0.17, volume: 0.2, type: 'sine' });
    this.playTone({ freqStart: 2093.0, duration: 0.3, delay: 0.17, volume: 0.055, type: 'sine' });
  }

  /** Joyful two-note chime when switching between Explore and Manage modes. */
  playModeSwitch(mode: 'management' | 'exploration'): void {
    this.playUiPopOpen();
    if (mode === 'exploration') {
      this.playTone({ freqStart: 587.3, duration: 0.12, delay: 0.02, volume: 0.13, type: 'sine' });
      this.playTone({ freqStart: 880.0, duration: 0.2, delay: 0.09, volume: 0.15, type: 'sine' });
    } else {
      this.playTone({ freqStart: 784.0, duration: 0.12, delay: 0.02, volume: 0.13, type: 'sine' });
      this.playTone({ freqStart: 587.3, duration: 0.2, delay: 0.09, volume: 0.14, type: 'sine' });
    }
  }

  /** Cozy harp/bell chord shimmer when toggling Golden Sunset vs Bright Daylight. */
  playLightingToggle(mood: LightingMood): void {
    const notes = mood === 'sunset' ? [523.25, 659.25, 783.99] : [659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone({
        freqStart: f,
        duration: 0.28,
        delay: i * 0.055,
        volume: 0.13,
        type: 'sine',
      });
    });
  }

  /** Magical bubbly warp-whoosh when teleporting or gliding via the Places menu. */
  playTeleport(): void {
    this.playUiWhoosh(true);
    this.playTone({ freqStart: 480, freqEnd: 960, duration: 0.16, delay: 0.03, volume: 0.14, type: 'sine' });
    this.playTone({ freqStart: 1046.5, duration: 0.22, delay: 0.12, volume: 0.12, type: 'sine' });
  }
}

export const sfxEngine = new OfficeSfxEngine();
