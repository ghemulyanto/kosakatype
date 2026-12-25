const MASTER_GAIN = 0.45;
const NOISE_DURATION = 0.12;

interface ToneOptions {
  frequency: number;
  endFrequency?: number;
  type?: OscillatorType;
  duration: number;
  peak: number;
  attack?: number;
  lowpass?: number;
}

type AudioContextCtor = typeof AudioContext;

export class SoundEngine {
  #context: AudioContext | null = null;
  #master: GainNode | null = null;
  #noiseBuffer: AudioBuffer | null = null;
  #muted = false;

  get muted(): boolean {
    return this.#muted;
  }

  setMuted(muted: boolean): void {
    this.#muted = muted;
    if (this.#master && this.#context) {
      this.#master.gain.setTargetAtTime(
        muted ? 0 : MASTER_GAIN,
        this.#context.currentTime,
        0.015,
      );
    }
  }

  unlock(): void {
    this.#ensureContext();
  }

  playKeyDown(): void {
    const context = this.#ensureContext();
    if (!context || !this.#master) return;
    const now = context.currentTime;

    const noise = context.createBufferSource();
    noise.buffer = this.#getNoiseBuffer(context);
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2400;
    filter.Q.value = 1.1;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    noise.connect(filter).connect(gain).connect(this.#master);
    noise.start(now);
    noise.stop(now + 0.05);

    this.#playTone(context, now, {
      frequency: 170,
      endFrequency: 90,
      type: 'sine',
      duration: 0.07,
      peak: 0.3,
      attack: 0.002,
    });
  }

  playCorrect(): void {
    const context = this.#ensureContext();
    if (!context) return;
    const now = context.currentTime;
    this.#playTone(context, now, {
      frequency: 659.25,
      type: 'triangle',
      duration: 0.12,
      peak: 0.16,
    });
    this.#playTone(context, now + 0.075, {
      frequency: 987.77,
      type: 'triangle',
      duration: 0.16,
      peak: 0.16,
    });
  }

  playMiss(): void {
    const context = this.#ensureContext();
    if (!context) return;
    const now = context.currentTime;
    this.#playTone(context, now, {
      frequency: 150,
      endFrequency: 96,
      type: 'sawtooth',
      duration: 0.17,
      peak: 0.16,
      attack: 0.004,
      lowpass: 800,
    });
  }

  playGameStart(): void {
    const context = this.#ensureContext();
    if (!context) return;
    const now = context.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((frequency, index) => {
      this.#playTone(context, now + index * 0.08, {
        frequency,
        type: 'triangle',
        duration: 0.18,
        peak: 0.14,
      });
    });
  }

  playGameOver(): void {
    const context = this.#ensureContext();
    if (!context) return;
    const now = context.currentTime;
    const notes = [392, 329.63, 261.63, 196];
    notes.forEach((frequency, index) => {
      this.#playTone(context, now + index * 0.11, {
        frequency,
        type: 'triangle',
        duration: 0.24,
        peak: 0.14,
      });
    });
  }

  dispose(): void {
    const context = this.#context;
    this.#context = null;
    this.#master = null;
    this.#noiseBuffer = null;
    if (context) void context.close().catch(() => {});
  }

  #ensureContext(): AudioContext | null {
    if (this.#muted || typeof window === 'undefined') return null;

    const AudioContextClass: AudioContextCtor | undefined =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!this.#context) {
      try {
        this.#context = new AudioContextClass();
        this.#master = this.#context.createGain();
        this.#master.gain.value = MASTER_GAIN;
        this.#master.connect(this.#context.destination);
      } catch {
        this.#context = null;
        this.#master = null;
        return null;
      }
    }

    if (this.#context.state === 'suspended') {
      void this.#context.resume().catch(() => {});
    }
    return this.#context;
  }

  #getNoiseBuffer(context: AudioContext): AudioBuffer {
    if (!this.#noiseBuffer) {
      const length = Math.floor(context.sampleRate * NOISE_DURATION);
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      this.#noiseBuffer = buffer;
    }
    return this.#noiseBuffer;
  }

  #playTone(context: AudioContext, startTime: number, options: ToneOptions): void {
    const master = this.#master;
    if (!master) return;

    const oscillator = context.createOscillator();
    oscillator.type = options.type ?? 'sine';
    oscillator.frequency.setValueAtTime(options.frequency, startTime);
    if (options.endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(options.endFrequency, 1),
        startTime + options.duration,
      );
    }

    const gain = context.createGain();
    const attack = options.attack ?? 0.008;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(options.peak, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + options.duration);

    let output: AudioNode = oscillator;
    if (options.lowpass !== undefined) {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = options.lowpass;
      oscillator.connect(filter);
      output = filter;
    }
    output.connect(gain).connect(master);

    oscillator.start(startTime);
    oscillator.stop(startTime + options.duration + 0.03);
  }
}
