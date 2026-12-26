import type { MetronomeSound, Subdivision, TimeSignature } from '../types';

export interface MetronomeTickEvent {
  beatIndex: number; // 0-indexed main beat in bar
  subIndex: number; // 0-indexed subdivision within beat
  beatsPerBar: number;
  barNumber: number; // 0 for count-in, 1+ for active bars
  isCountIn: boolean;
  bpm: number;
}

export interface MetronomeOptions {
  bpm: number;
  timeSignature: TimeSignature;
  subdivision: Subdivision;
  sound: MetronomeSound;
  volume: number;
  countInBars: 0 | 1;
  autoStepEnabled: boolean;
  autoStepBars: number;
  autoStepIncrement: number;
  autoStepMaxBpm: number;
  onTick?: (event: MetronomeTickEvent) => void;
  onBpmAutoChange?: (newBpm: number) => void;
}

export function getBeatsPerBar(timeSignature: TimeSignature): number {
  switch (timeSignature) {
    case '2/4':
    case '2/2':
    case '6/8':
      return 2;
    case '3/4':
    case '3/8':
      return 3;
    case '4/4':
    default:
      return 4;
  }
}

export class MetronomeEngine {
  private audioCtx: AudioContext | null = null;
  private timerId: number | null = null;
  private isRunning = false;

  private nextNoteTime = 0;
  private currentSubStep = 0;
  private currentBar = 0;
  private activeBarsCompleted = 0;

  private options: MetronomeOptions;

  private readonly lookaheadMs = 25;
  private readonly scheduleAheadSec = 0.1;

  constructor(options: MetronomeOptions) {
    this.options = { ...options };
  }

  private ensureContext(): AudioContext {
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  updateOptions(partial: Partial<MetronomeOptions>): void {
    this.options = { ...this.options, ...partial };
  }

  start(): void {
    if (this.isRunning) return;
    const ctx = this.ensureContext();
    this.isRunning = true;
    this.currentSubStep = 0;
    this.currentBar = this.options.countInBars > 0 ? 0 : 1;
    this.activeBarsCompleted = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;

    this.timerId = window.setInterval(() => this.scheduler(), this.lookaheadMs);
  }

  stop(): void {
    this.isRunning = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  getRunning(): boolean {
    return this.isRunning;
  }

  playSuccessChime(enabled: boolean): void {
    if (!enabled) return;
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.14 * Math.max(0.2, this.options.volume), now + idx * 0.07 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.3);
      });
    } catch {
      // Ignore audio errors when context cannot start
    }
  }

  playStepTick(enabled: boolean): void {
    if (!enabled) return;
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.12 * Math.max(0.2, this.options.volume), now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      // Ignore
    }
  }

  private scheduler(): void {
    if (!this.audioCtx || !this.isRunning) return;
    while (this.nextNoteTime < this.audioCtx.currentTime + this.scheduleAheadSec) {
      this.scheduleNote(this.nextNoteTime);
      this.advanceNote();
    }
  }

  private scheduleNote(time: number): void {
    if (!this.audioCtx) return;
    const beatsPerBar = getBeatsPerBar(this.options.timeSignature);
    const sub = this.options.subdivision;
    const beatIndex = Math.floor(this.currentSubStep / sub) % beatsPerBar;
    const subIndex = this.currentSubStep % sub;
    const isCountIn = this.currentBar === 0;
    const isAccent = beatIndex === 0 && subIndex === 0;
    const isSub = subIndex > 0;

    // Schedule Web Audio click
    this.synthesizeClick(time, isAccent, isSub, isCountIn);

    // Schedule UI callback synchronized to audio time
    const delayMs = Math.max(0, (time - this.audioCtx.currentTime) * 1000);
    const snapshot: MetronomeTickEvent = {
      beatIndex,
      subIndex,
      beatsPerBar,
      barNumber: this.currentBar,
      isCountIn,
      bpm: this.options.bpm,
    };
    window.setTimeout(() => {
      if (this.isRunning) {
        this.options.onTick?.(snapshot);
      }
    }, delayMs);
  }

  private synthesizeClick(time: number, isAccent: boolean, isSub: boolean, isCountIn: boolean): void {
    if (!this.audioCtx) return;
    const ctx = this.audioCtx;
    const vol = Math.max(0, Math.min(1, this.options.volume));
    if (vol <= 0.001) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    let freq = 880;
    let peak = vol * 0.55;
    let decay = 0.045;

    if (this.options.sound === 'woodblock') {
      osc.type = 'triangle';
      freq = isCountIn ? (isAccent ? 1320 : 1040) : isAccent ? 1180 : isSub ? 640 : 860;
      peak = isAccent ? vol * 0.72 : isSub ? vol * 0.25 : vol * 0.48;
      decay = isSub ? 0.028 : 0.045;
    } else if (this.options.sound === 'click') {
      osc.type = 'square';
      freq = isCountIn ? (isAccent ? 1600 : 1200) : isAccent ? 1500 : isSub ? 820 : 1080;
      peak = isAccent ? vol * 0.42 : isSub ? vol * 0.14 : vol * 0.28;
      decay = 0.022;
    } else {
      osc.type = 'sine';
      freq = isCountIn ? (isAccent ? 980 : 780) : isAccent ? 920 : isSub ? 520 : 680;
      peak = isAccent ? vol * 0.65 : isSub ? vol * 0.22 : vol * 0.42;
      decay = 0.055;
    }

    osc.frequency.setValueAtTime(freq, time);
    if (this.options.sound === 'woodblock') {
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, time + decay);
    }

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + decay + 0.01);
  }

  private advanceNote(): void {
    const beatsPerBar = getBeatsPerBar(this.options.timeSignature);
    const sub = this.options.subdivision;
    const totalSubStepsPerBar = beatsPerBar * sub;

    const secondsPerBeat = 60.0 / Math.max(30, Math.min(240, this.options.bpm));
    this.nextNoteTime += secondsPerBeat / sub;

    this.currentSubStep += 1;
    if (this.currentSubStep >= totalSubStepsPerBar) {
      this.currentSubStep = 0;
      if (this.currentBar === 0) {
        this.currentBar = 1;
      } else {
        this.currentBar += 1;
        this.activeBarsCompleted += 1;
        if (
          this.options.autoStepEnabled &&
          this.options.autoStepBars > 0 &&
          this.activeBarsCompleted % this.options.autoStepBars === 0 &&
          this.options.bpm < this.options.autoStepMaxBpm
        ) {
          const nextBpm = Math.min(
            this.options.autoStepMaxBpm,
            this.options.bpm + this.options.autoStepIncrement,
          );
          this.options.bpm = nextBpm;
          this.options.onBpmAutoChange?.(nextBpm);
        }
      }
    }
  }
}
