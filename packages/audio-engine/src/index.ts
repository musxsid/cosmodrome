import type { AudioBiomeId } from "@cosmodrome/contracts";
export * from "./voice.js";

export type SfxKind = "tick" | "click" | "warp" | "chime" | "scanner";

interface BiomeRecipe {
  readonly freqs: readonly number[];
  readonly wave: OscillatorType;
  readonly noiseGain: number;
  readonly noiseFilterHz: number;
  readonly lfoHz: number;
}

const BIOME_RECIPES: Record<AudioBiomeId, BiomeRecipe> = {
  "orbital-wind": {
    freqs: [130.81, 196.0, 246.94, 293.66],
    wave: "sine",
    noiseGain: 0.035,
    noiseFilterHz: 620,
    lfoHz: 0.14,
  },
  "reactor-hum": {
    freqs: [73.42, 110.0, 146.83],
    wave: "triangle",
    noiseGain: 0.025,
    noiseFilterHz: 240,
    lfoHz: 0.45,
  },
  "glass-rain": {
    freqs: [174.61, 220.0, 261.63, 329.63],
    wave: "sine",
    noiseGain: 0.05,
    noiseFilterHz: 1850,
    lfoHz: 0.22,
  },
  "neon-synth": {
    freqs: [82.41, 123.47, 164.81, 246.94],
    wave: "sawtooth",
    noiseGain: 0.015,
    noiseFilterHz: 950,
    lfoHz: 1.6,
  },
  "pirate-lofi": {
    freqs: [110.0, 138.59, 174.61, 220.0],
    wave: "triangle",
    noiseGain: 0.03,
    noiseFilterHz: 1200,
    lfoHz: 0.35,
  },
};

interface ActiveVoice {
  stop: () => void;
}

/**
 * Adaptive Web Audio API engine that generates biome soundscapes,
 * low-pass muffle transitions for OS overlays, tactile UI SFX, and live FFT spectrums.
 */
export class CosmodromeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muffleFilter: BiquadFilterNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeVoice: ActiveVoice | null = null;

  private currentBiome: AudioBiomeId = "orbital-wind";
  private muted = true;
  private muffled = false;
  private volume = 0.55;

  public async unlock(startUnmuted = true): Promise<void> {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      const muffleFilter = ctx.createBiquadFilter();
      const compressor = ctx.createDynamicsCompressor();
      const analyser = ctx.createAnalyser();

      muffleFilter.type = "lowpass";
      muffleFilter.frequency.value = this.muffled ? 650 : 18000;
      muffleFilter.Q.value = 0.8;

      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.82;

      masterGain.gain.value = 0;

      muffleFilter.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.muffleFilter = muffleFilter;
      this.analyser = analyser;
      this.noiseBuffer = this.createNoiseBuffer(ctx);
    }

    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }

    this.setMuted(!startUnmuted);
    if (startUnmuted && !this.activeVoice) {
      this.startBiomeVoice(this.currentBiome);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(muted ? 0 : this.volume, now + 0.25);

    if (!muted && !this.activeVoice) {
      this.startBiomeVoice(this.currentBiome);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (!this.muted && this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  /**
   * Sweeps a low-pass filter down to 650 Hz when OS windows or Recruiter Express open,
   * creating an underwater / behind-glass pause effect without cutting the music.
   */
  public setMuffled(muffled: boolean): void {
    this.muffled = muffled;
    if (!this.ctx || !this.muffleFilter) return;
    const targetHz = muffled ? 650 : 18000;
    this.muffleFilter.frequency.setTargetAtTime(targetHz, this.ctx.currentTime, 0.14);
  }

  public setBiome(biome: AudioBiomeId): void {
    if (this.currentBiome === biome && this.activeVoice) return;
    this.currentBiome = biome;
    if (this.ctx && !this.muted) {
      this.startBiomeVoice(biome);
    }
  }

  public playSfx(kind: SfxKind): void {
    if (this.muted || !this.ctx || !this.muffleFilter) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (kind === "chime") {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.065);
        gain.gain.setValueAtTime(0.001, now + idx * 0.065);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.065 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.38);
        osc.connect(gain);
        gain.connect(this.muffleFilter!);
        osc.start(now + idx * 0.065);
        osc.stop(now + idx * 0.065 + 0.4);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === "tick") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.035);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      osc.connect(gain);
      gain.connect(this.muffleFilter);
      osc.start(now);
      osc.stop(now + 0.045);
      return;
    }

    if (kind === "click") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.055);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.muffleFilter);
      osc.start(now);
      osc.stop(now + 0.065);
      return;
    }

    if (kind === "scanner") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(1420, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      osc.connect(gain);
      gain.connect(this.muffleFilter);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }

    // "warp"
    osc.type = "triangle";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.28);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(gain);
    gain.connect(this.muffleFilter);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  /**
   * Populates a caller-provided Uint8Array without allocating memory inside 60 FPS loops.
   */
  public sampleSpectrum(target: Uint8Array<ArrayBuffer>): number {
    if (!this.analyser || this.muted) {
      target.fill(0);
      return 0;
    }
    this.analyser.getByteFrequencyData(target);
    let sum = 0;
    for (let i = 0; i < target.length; i++) {
      sum += target[i] ?? 0;
    }
    return target.length > 0 ? sum / (target.length * 255) : 0;
  }

  public dispose(): void {
    this.activeVoice?.stop();
    this.activeVoice = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private startBiomeVoice(biome: AudioBiomeId): void {
    if (!this.ctx || !this.muffleFilter) return;
    const ctx = this.ctx;
    const prev = this.activeVoice;
    if (prev) prev.stop();

    const recipe = BIOME_RECIPES[biome];
    const now = ctx.currentTime;

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(1, now + 0.75);

    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = "lowpass";
    toneFilter.frequency.setValueAtTime(recipe.wave === "sawtooth" ? 900 : 2200, now);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = recipe.lfoHz;
    lfoGain.gain.value = recipe.wave === "sawtooth" ? 320 : 180;
    lfo.connect(lfoGain);
    lfoGain.connect(toneFilter.frequency);
    lfo.start(now);

    const oscillators: OscillatorNode[] = [];
    for (const freq of recipe.freqs) {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = recipe.wave;
      osc.frequency.setValueAtTime(freq, now);
      oscGain.gain.value = 0.045 / recipe.freqs.length;
      osc.connect(oscGain);
      oscGain.connect(toneFilter);
      osc.start(now);
      oscillators.push(osc);
    }

    let noiseSource: AudioBufferSourceNode | null = null;
    if (this.noiseBuffer) {
      noiseSource = ctx.createBufferSource();
      noiseSource.buffer = this.noiseBuffer;
      noiseSource.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.value = recipe.noiseFilterHz;
      noiseFilter.Q.value = 0.7;

      const noiseGain = ctx.createGain();
      noiseGain.gain.value = recipe.noiseGain;

      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(voiceGain);
      noiseSource.start(now);
    }

    toneFilter.connect(voiceGain);
    voiceGain.connect(this.muffleFilter);

    let stopped = false;
    this.activeVoice = {
      stop: () => {
        if (stopped) return;
        stopped = true;
        const t = ctx.currentTime;
        voiceGain.gain.cancelScheduledValues(t);
        voiceGain.gain.setValueAtTime(voiceGain.gain.value, t);
        voiceGain.gain.linearRampToValueAtTime(0.0001, t + 0.55);
        const stopAt = t + 0.6;
        for (const osc of oscillators) {
          osc.stop(stopAt);
        }
        lfo.stop(stopAt);
        noiseSource?.stop(stopAt);
      },
    };
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Gentle pink/brownish noise smoothing so wind & rain feel warm, not harsh static
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 2.5;
    }
    return buffer;
  }
}
