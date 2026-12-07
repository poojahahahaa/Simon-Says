import { GardenObjectId, GameSettings } from '../types/game';

const OBJECT_FREQUENCIES: Record<GardenObjectId, number> = {
  flower: 349.23, // F4
  firefly: 523.25, // C5
  mushroom: 392.0, // G4
  fountain: 587.33, // D5
  leaf: 440.0, // A4
};

// Warm forest pentatonic melody phrases (C major / A minor pastoral scale)
const MUSIC_MOTIF: Array<{ freq: number; padFreq: number }> = [
  { freq: 392.0, padFreq: 196.0 }, // G4 / G3
  { freq: 440.0, padFreq: 220.0 }, // A4 / A3
  { freq: 523.25, padFreq: 261.63 }, // C5 / C4
  { freq: 587.33, padFreq: 220.0 }, // D5 / A3
  { freq: 659.25, padFreq: 261.63 }, // E5 / C4
  { freq: 523.25, padFreq: 196.0 }, // C5 / G3
  { freq: 440.0, padFreq: 174.61 }, // A4 / F3
  { freq: 392.0, padFreq: 196.0 }, // G4 / G3
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceRunning = false;
  private ambienceTimer: number | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;

  private settings: GameSettings = {
    masterVolume: 85,
    soundIntensity: 75,
    musicIntensity: 55,
    musicEnabled: true,
    muted: false,
    hapticsEnabled: true,
    unlockAllLevels: false,
    gazeDwellEnabled: true,
    gazeDwellMs: 950,
    visualIntensity: 'balanced',
    difficulty: 'adaptive',
    instructionMode: 'both',
  };

  public updateSettings(next: GameSettings): void {
    const prevMuted = this.settings.muted;
    this.settings = { ...next };

    if (this.ctx && this.masterGain && this.sfxGain && this.musicGain && this.ambienceGain) {
      const t = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.getMasterLevel(), t, 0.06);
      this.sfxGain.gain.setTargetAtTime(this.getSfxLevel(), t, 0.06);
      this.musicGain.gain.setTargetAtTime(this.getMusicLevel(), t, 0.08);
      this.ambienceGain.gain.setTargetAtTime(this.getAmbienceLevel(), t, 0.08);
    }

    if (next.muted && !prevMuted) {
      this.stopSpeech();
    }
  }

  private getMasterLevel(): number {
    if (this.settings.muted) return 0;
    return Math.max(0, Math.min(1, this.settings.masterVolume / 100));
  }

  private getSfxLevel(): number {
    return Math.max(0, Math.min(1, this.settings.soundIntensity / 100)) * 0.65;
  }

  private getMusicLevel(): number {
    if (!this.settings.musicEnabled) return 0;
    return Math.max(0, Math.min(1, this.settings.musicIntensity / 100)) * 0.28;
  }

  private getAmbienceLevel(): number {
    return Math.max(0, Math.min(1, this.settings.soundIntensity / 100)) * 0.22;
  }

  public unlock(fromUserGesture = false): void {
    if (typeof window === 'undefined') return;
    const userActivation = (navigator as unknown as { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (!fromUserGesture && userActivation && !userActivation.hasBeenActive) {
      return;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getMasterLevel();
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.getSfxLevel();
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.getMusicLevel();
      this.musicGain.connect(this.masterGain);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = this.getAmbienceLevel();
      this.ambienceGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.startAmbience();
    this.startMusicLoop();
  }

  private startAmbience(): void {
    if (this.ambienceRunning || !this.ctx || !this.ambienceGain) return;
    this.ambienceRunning = true;

    // Gentle filtered forest wind with slow LFO sway
    try {
      const bufferSize = this.ctx.sampleRate * 3;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 1.8;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      // Subtle wind swell modulation
      const windLfo = this.ctx.createOscillator();
      windLfo.frequency.value = 0.11;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 110;
      windLfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      windLfo.start();

      const breezeGain = this.ctx.createGain();
      breezeGain.gain.value = 0.14;

      noise.connect(filter);
      filter.connect(breezeGain);
      breezeGain.connect(this.ambienceGain);
      noise.start();
    } catch {
      // Ignore audio errors on restricted devices
    }

    // Occasional distant soft firefly chime sparkle
    const scheduleChime = () => {
      if (!this.ambienceRunning) return;
      if (
        this.ctx &&
        this.ctx.state === 'running' &&
        !this.settings.muted &&
        this.settings.masterVolume > 0 &&
        this.settings.soundIntensity > 5
      ) {
        const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
        const freq = notes[Math.floor(Math.random() * notes.length)];
        this.playToneTo(this.ambienceGain, freq, 1.05, 'sine', 0.08, 0);
      }
      this.ambienceTimer = window.setTimeout(scheduleChime, 4800 + Math.random() * 4200);
    };
    this.ambienceTimer = window.setTimeout(scheduleChime, 2600);
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;

    const tickMusic = () => {
      if (
        this.ctx &&
        this.musicGain &&
        this.ctx.state === 'running' &&
        !this.settings.muted &&
        this.settings.masterVolume > 0 &&
        this.settings.musicEnabled &&
        this.settings.musicIntensity > 0
      ) {
        const entry = MUSIC_MOTIF[this.musicStep % MUSIC_MOTIF.length];
        // Soft felt-like kalimba bell + warm low pad
        this.playToneTo(this.musicGain, entry.freq, 1.4, 'sine', 0.16, 0);
        if (this.musicStep % 2 === 0) {
          this.playToneTo(this.musicGain, entry.padFreq, 2.4, 'triangle', 0.09, 0.02);
        }
        this.musicStep = (this.musicStep + 1) % MUSIC_MOTIF.length;
      }
      this.musicTimer = window.setTimeout(tickMusic, 1650);
    };

    this.musicTimer = window.setTimeout(tickMusic, 1400);
  }

  private playToneTo(
    destination: GainNode | null,
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    peakGain = 0.18,
    delaySec = 0
  ): void {
    if (!this.ctx || !destination || this.settings.muted || this.settings.masterVolume <= 0) {
      return;
    }
    const now = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peakGain), now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.04);
  }

  public playObjectChime(id: GardenObjectId): void {
    this.unlock();
    if (this.settings.soundIntensity <= 0) return;
    const base = OBJECT_FREQUENCIES[id];
    const jitter = 1 + (Math.random() - 0.5) * 0.03;
    this.playToneTo(this.sfxGain, base * jitter, 0.55, 'sine', 0.24, 0);
    this.playToneTo(this.sfxGain, base * 1.5 * jitter, 0.45, 'triangle', 0.08, 0.02);
  }

  public playInstructionCue(isSimonSays: boolean): void {
    this.unlock();
    if (this.settings.soundIntensity <= 0) return;
    if (isSimonSays) {
      this.playToneTo(this.sfxGain, 523.25, 0.35, 'sine', 0.16, 0);
      this.playToneTo(this.sfxGain, 659.25, 0.45, 'sine', 0.18, 0.11);
    } else {
      this.playToneTo(this.sfxGain, 440.0, 0.4, 'triangle', 0.12, 0);
    }
  }

  public playGazeFocusCue(): void {
    this.unlock();
    if (this.settings.soundIntensity <= 0) return;
    this.playToneTo(this.sfxGain, 740.0, 0.22, 'sine', 0.065, 0);
  }

  public playChapterTransition(): void {
    this.unlock();
    if (this.settings.soundIntensity <= 0) return;
    this.playToneTo(this.sfxGain, 392.0, 0.55, 'sine', 0.14, 0);
    this.playToneTo(this.sfxGain, 493.88, 0.6, 'sine', 0.14, 0.09);
    this.playToneTo(this.sfxGain, 587.33, 0.8, 'triangle', 0.12, 0.18);
    this.playToneTo(this.sfxGain, 783.99, 0.9, 'sine', 0.1, 0.27);
  }

  public playSuccess(): void {
    this.unlock();
    if (this.settings.soundIntensity <= 0) return;
    this.playToneTo(this.sfxGain, 523.25, 0.35, 'sine', 0.18, 0);
    this.playToneTo(this.sfxGain, 659.25, 0.4, 'sine', 0.2, 0.09);
    this.playToneTo(this.sfxGain, 783.99, 0.65, 'sine', 0.22, 0.18);
  }

  public playGentleTryAgain(): void {
    this.unlock();
    if (this.settings.soundIntensity <= 0) return;
    this.playToneTo(this.sfxGain, 329.63, 0.35, 'triangle', 0.14, 0);
    this.playToneTo(this.sfxGain, 293.66, 0.45, 'sine', 0.13, 0.14);
  }

  public playLevelComplete(): void {
    this.unlock();
    if (this.settings.soundIntensity <= 0) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playToneTo(this.sfxGain, freq, 0.6, 'sine', 0.18, idx * 0.11);
    });
  }

  public speakInstruction(text: string): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (
      this.settings.muted ||
      this.settings.masterVolume <= 0 ||
      this.settings.soundIntensity <= 0
    ) {
      return;
    }
    if (this.settings.instructionMode === 'text') return;

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.92;
      utterance.pitch = 1.06;
      const combined = (this.settings.masterVolume / 100) * (this.settings.soundIntensity / 100);
      utterance.volume = Math.max(0.15, Math.min(1, combined));
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(
        (v) => v.lang.startsWith('en') && /natural|samantha|aria|google|serena|daniel/i.test(v.name)
      );
      if (preferred) {
        utterance.voice = preferred;
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      // SpeechSynthesis is optional; audio chimes remain active
    }
  }

  public stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  public dispose(): void {
    this.ambienceRunning = false;
    if (this.ambienceTimer !== null) {
      clearTimeout(this.ambienceTimer);
      this.ambienceTimer = null;
    }
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    this.stopSpeech();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const soundEngine = new SoundEngine();
