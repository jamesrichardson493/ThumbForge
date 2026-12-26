import type {
  AutoRampConfig,
  GuitarString,
  MetronomeSound,
  SubdivisionMode,
  TabMeasure,
  TabNote,
  VoiceMixMode,
} from '../types/thumb';
import { getMidiNote } from '../data/fretboard';
import { getFingerstyleBuffer, type SynthVariant } from './acousticFingerstyleSynth';
import {
  clampBpm,
  computeEighthSwingOffsetSec,
  computePendulumAngle,
} from './metronomeMath';

export interface AudioVisualSnapshot {
  isRunning: boolean;
  isCountIn: boolean;
  countInBeat: number; // 1..4 during count-in
  continuousBeat: number;
  currentBeatInBar: number; // 0..3
  currentSixteenthInBeat: number; // 0..3
  activeBarIndex: number;
  activeSlotIndex: number; // -1 when stopped/count-in, else 0..15
  angleDeg: number;
}

interface ScheduledEvent {
  audioTime: number;
  continuousBeat: number;
  isCountIn: boolean;
  countInBeat: number;
  barIndex: number;
  slotIndex: number; // 0..15
}

interface ActiveStringVoice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

export class ThumbAudioEngine {
  private ctx: AudioContext | null = null;
  private timerId: number | null = null;

  private isRunning = false;
  private measures: TabMeasure[] = [];
  private bpm = 86;
  private targetBpm = 100;
  private sound: MetronomeSound = 'woodblock';
  private subdivision: SubdivisionMode = 'eighth';
  private swingAmount = 0;
  private countInEnabled = true;
  private autoRamp: AutoRampConfig = { enabled: false, bpmStep: 2, everyBars: 4 };
  private loopBarIndex: number | null = null;

  private voiceMixMode: VoiceMixMode = 'both';
  private bassVolume = 0.85;
  private trebleVolume = 0.85;
  private metronomeVolume = 0.65;

  private nextNoteTime = 0;
  private nextStepIndex = 0;
  private countInRemaining = 0;
  private continuousBeatCounter = 0;
  private currentBarIndex = 0;
  private barsPlayedSinceRamp = 0;

  private eventQueue: ScheduledEvent[] = [];
  private activeStringVoices = new Map<GuitarString, ActiveStringVoice>();
  private lastVisualEvent: ScheduledEvent | null = null;
  private lastAngleDeg = -75;

  private onBpmRamp?: (newBpm: number) => void;
  private onStateChange?: (isRunning: boolean) => void;

  constructor(callbacks?: {
    onBpmRamp?: (newBpm: number) => void;
    onStateChange?: (isRunning: boolean) => void;
  }) {
    this.onBpmRamp = callbacks?.onBpmRamp;
    this.onStateChange = callbacks?.onStateChange;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMeasures(measures: TabMeasure[]): void {
    this.measures = measures;
    if (this.currentBarIndex >= measures.length) {
      this.currentBarIndex = 0;
    }
    if (this.loopBarIndex !== null && this.loopBarIndex >= measures.length) {
      this.loopBarIndex = null;
    }
  }

  public setBpm(bpm: number): void {
    this.bpm = clampBpm(bpm);
  }

  public setTargetBpm(targetBpm: number): void {
    this.targetBpm = clampBpm(targetBpm);
  }

  public setSound(sound: MetronomeSound): void {
    this.sound = sound;
  }

  public setSubdivision(subdivision: SubdivisionMode): void {
    this.subdivision = subdivision;
  }

  public setSwingAmount(amount: number): void {
    this.swingAmount = Math.max(0, Math.min(0.42, amount));
  }

  public setCountInEnabled(enabled: boolean): void {
    this.countInEnabled = enabled;
  }

  public setAutoRamp(config: AutoRampConfig): void {
    this.autoRamp = config;
    this.barsPlayedSinceRamp = 0;
  }

  public setLoopBarIndex(index: number | null): void {
    this.loopBarIndex = index;
    if (index !== null && index >= 0 && index < this.measures.length) {
      this.currentBarIndex = index;
    }
  }

  public setVoiceMixMode(mode: VoiceMixMode): void {
    this.voiceMixMode = mode;
  }

  public setBassVolume(vol: number): void {
    this.bassVolume = Math.max(0, Math.min(1, vol));
  }

  public setTrebleVolume(vol: number): void {
    this.trebleVolume = Math.max(0, Math.min(1, vol));
  }

  public setMetronomeVolume(vol: number): void {
    this.metronomeVolume = Math.max(0, Math.min(1, vol));
  }

  public setOnBpmRamp(cb: ((newBpm: number) => void) | undefined): void {
    this.onBpmRamp = cb;
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  public start(): void {
    if (this.isRunning) return;
    const ctx = this.ensureContext();
    this.isRunning = true;
    this.eventQueue = [];
    this.lastVisualEvent = null;
    this.barsPlayedSinceRamp = 0;
    this.continuousBeatCounter = 0;
    this.currentBarIndex =
      this.loopBarIndex !== null && this.loopBarIndex < this.measures.length
        ? this.loopBarIndex
        : 0;
    this.nextStepIndex = 0;
    this.countInRemaining = this.countInEnabled ? 4 : 0;
    this.nextNoteTime = ctx.currentTime + 0.08;

    this.timerId = window.setInterval(() => this.scheduler(), 25);
    this.onStateChange?.(true);
  }

  public stop(): void {
    if (!this.isRunning) return;
    this.isRunning = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.eventQueue = [];
    this.lastVisualEvent = null;
    this.stopAllVoices();
    this.onStateChange?.(false);
  }

  public restart(): void {
    const wasRunning = this.isRunning;
    this.stop();
    if (wasRunning) {
      this.start();
    }
  }

  public playStageChime(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.02;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.09);
      gain.gain.setValueAtTime(0.001, now + idx * 0.09);
      gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.09 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.09 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.5);
    });
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private stopAllVoices(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const voice of this.activeStringVoices.values()) {
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setValueAtTime(Math.max(0.001, voice.gain.gain.value), now);
        voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
        voice.source.stop(now + 0.02);
      } catch {
        // Voice may already have stopped
      }
    }
    this.activeStringVoices.clear();
  }

  private scheduler(): void {
    if (!this.ctx || !this.isRunning) return;
    const lookaheadSec = 0.12;

    while (this.nextNoteTime < this.ctx.currentTime + lookaheadSec) {
      if (this.countInRemaining > 0) {
        const countInBeat = 5 - this.countInRemaining; // 1..4
        const audioTime = this.nextNoteTime;
        this.scheduleMetronomeClick(audioTime, countInBeat - 1, 0, true);
        this.eventQueue.push({
          audioTime,
          continuousBeat: this.continuousBeatCounter,
          isCountIn: true,
          countInBeat,
          barIndex: this.currentBarIndex,
          slotIndex: -1,
        });
        this.countInRemaining -= 1;
        this.continuousBeatCounter += 1;
        this.nextNoteTime += 60 / this.bpm;
        continue;
      }

      const slotIndex = this.nextStepIndex; // 0..15
      const beatInBar = Math.floor(slotIndex / 4); // 0..3
      const subInBeat = (slotIndex % 4) as 0 | 1 | 2 | 3;
      const swingOffset = computeEighthSwingOffsetSec(subInBeat, this.bpm, this.swingAmount);
      const audioTime = this.nextNoteTime + swingOffset;

      // Metronome click scheduling
      if (
        subInBeat === 0 ||
        (this.subdivision === 'eighth' && subInBeat === 2) ||
        this.subdivision === 'sixteenth'
      ) {
        this.scheduleMetronomeClick(audioTime, beatInBar, subInBeat, false);
      }

      // Guitar tab notes scheduling
      const bar = this.measures[this.currentBarIndex];
      if (bar && bar.slots[slotIndex]) {
        for (const note of bar.slots[slotIndex]) {
          this.scheduleTabNote(audioTime, note, Boolean(bar.palmMuteBass));
        }
      }

      this.eventQueue.push({
        audioTime,
        continuousBeat: this.continuousBeatCounter + subInBeat * 0.25,
        isCountIn: false,
        countInBeat: 0,
        barIndex: this.currentBarIndex,
        slotIndex,
      });

      const secPer16th = 60 / this.bpm / 4;
      this.nextNoteTime += secPer16th;
      this.nextStepIndex += 1;

      if (this.nextStepIndex % 4 === 0) {
        this.continuousBeatCounter += 1;
      }

      if (this.nextStepIndex >= 16) {
        this.nextStepIndex = 0;
        this.barsPlayedSinceRamp += 1;

        if (this.loopBarIndex === null && this.measures.length > 0) {
          this.currentBarIndex = (this.currentBarIndex + 1) % this.measures.length;
        }

        if (
          this.autoRamp.enabled &&
          this.autoRamp.everyBars > 0 &&
          this.barsPlayedSinceRamp >= this.autoRamp.everyBars
        ) {
          this.barsPlayedSinceRamp = 0;
          const cap = Math.max(this.targetBpm + 20, this.bpm);
          const nextBpm = clampBpm(Math.min(cap, this.bpm + this.autoRamp.bpmStep));
          if (nextBpm !== this.bpm) {
            this.bpm = nextBpm;
            this.onBpmRamp?.(nextBpm);
          }
        }
      }
    }
  }

  private scheduleMetronomeClick(
    time: number,
    beatInBar: number,
    subInBeat: number,
    isCountIn: boolean
  ): void {
    if (!this.ctx || this.sound === 'muted' || this.metronomeVolume <= 0.005) return;

    const ctx = this.ctx;
    const vol = this.metronomeVolume;

    if (isCountIn) {
      this.playToneClick(ctx, time, beatInBar === 0 ? 1320 : 940, 0.045, vol * 0.42, 'triangle');
      return;
    }

    if (this.sound === 'backbeat-2-4') {
      if (subInBeat === 0) {
        if (beatInBar === 1 || beatInBar === 3) {
          this.playWoodblock(ctx, time, 1180, vol * 0.48);
        } else {
          this.playToneClick(ctx, time, beatInBar === 0 ? 520 : 390, 0.032, vol * 0.22, 'sine');
        }
      } else if (subInBeat === 2) {
        this.playToneClick(ctx, time, 1450, 0.02, vol * 0.14, 'triangle');
      } else {
        this.playToneClick(ctx, time, 1720, 0.014, vol * 0.09, 'sine');
      }
      return;
    }

    if (this.sound === 'thumb-pulse') {
      if (subInBeat === 0) {
        const freq = beatInBar === 0 ? 165 : beatInBar === 2 ? 140 : 120;
        this.playToneClick(ctx, time, freq, 0.065, vol * (beatInBar === 0 ? 0.56 : 0.42), 'sine');
      } else if (subInBeat === 2) {
        this.playToneClick(ctx, time, 1080, 0.02, vol * 0.16, 'triangle');
      } else {
        this.playToneClick(ctx, time, 1520, 0.015, vol * 0.08, 'sine');
      }
      return;
    }

    if (this.sound === 'rimclick') {
      if (subInBeat === 0) {
        this.playRimClick(ctx, time, beatInBar === 0 ? 1.0 : 0.68, vol * 0.52);
      } else if (subInBeat === 2) {
        this.playRimClick(ctx, time, 0.36, vol * 0.34);
      } else {
        this.playRimClick(ctx, time, 0.22, vol * 0.22);
      }
      return;
    }

    // Default: crisp studio woodblock
    if (subInBeat === 0) {
      const freq = beatInBar === 0 ? 1240 : 880;
      this.playWoodblock(ctx, time, freq, vol * (beatInBar === 0 ? 0.5 : 0.38));
    } else if (subInBeat === 2) {
      this.playWoodblock(ctx, time, 1580, vol * 0.18);
    } else {
      this.playWoodblock(ctx, time, 1860, vol * 0.11);
    }
  }

  private playToneClick(
    ctx: AudioContext,
    time: number,
    freq: number,
    dur: number,
    gainAmt: number,
    type: OscillatorType
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.62), time + dur);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainAmt, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  private playWoodblock(ctx: AudioContext, time: number, freq: number, gainAmt: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, time + 0.042);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 1.15, time);
    filter.Q.setValueAtTime(3.2, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainAmt, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + 0.048);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  private playRimClick(ctx: AudioContext, time: number, intensity: number, gainAmt: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980 * (0.8 + intensity * 0.25), time);
    osc.frequency.exponentialRampToValueAtTime(240, time + 0.025);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(600, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainAmt * intensity, time + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + 0.028);

    osc.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.035);
  }

  private scheduleTabNote(time: number, note: TabNote, barPalmMuteBass: boolean): void {
    if (!this.ctx) return;

    // Respect Voice Isolation Mode (Both / Thumb P Only / Treble i,m,a Only)
    if (this.voiceMixMode === 'bass-only' && note.voice !== 'bass') return;
    if (this.voiceMixMode === 'treble-only' && note.voice !== 'treble') return;

    const voiceVol = note.voice === 'bass' ? this.bassVolume : this.trebleVolume;
    if (voiceVol <= 0.005) return;

    const ctx = this.ctx;
    let variant: SynthVariant;
    if (note.technique === 'slap') {
      variant = 'slap';
    } else if (note.voice === 'bass') {
      variant = note.technique === 'pm' || barPalmMuteBass ? 'bass-pm' : 'bass-open';
    } else if (note.technique === 'hammer' || note.technique === 'pull' || note.technique === 'slide') {
      variant = 'treble-slur';
    } else if (note.technique === 'harmonic') {
      variant = 'treble-harmonic';
    } else {
      variant = 'treble';
    }

    const midi = note.technique === 'slap' ? 40 : getMidiNote(note.string, note.fret);
    const buffer = getFingerstyleBuffer(ctx, midi, variant);

    // Per-string voice choking so repeated plucks on the same string sound crisp & natural
    const existing = this.activeStringVoices.get(note.string);
    if (existing) {
      try {
        existing.gain.gain.cancelScheduledValues(time);
        existing.gain.gain.setValueAtTime(Math.max(0.001, existing.gain.gain.value), time);
        existing.gain.gain.linearRampToValueAtTime(0.0001, time + 0.008);
        existing.source.stop(time + 0.012);
      } catch {
        // Ignore already-ended nodes
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const gain = ctx.createGain();
    const accentBoost = note.accent ? 1.28 : 1.0;
    const baseGain =
      note.technique === 'slap'
        ? 0.56
        : note.voice === 'bass'
          ? 0.48
          : 0.42;
    const finalGain = Math.min(0.95, baseGain * voiceVol * accentBoost);
    gain.gain.setValueAtTime(finalGain, time);

    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(time);

    const record: ActiveStringVoice = { source, gain };
    this.activeStringVoices.set(note.string, record);
    source.onended = () => {
      if (this.activeStringVoices.get(note.string) === record) {
        this.activeStringVoices.delete(note.string);
      }
    };
  }

  public getVisualSnapshot(): AudioVisualSnapshot {
    if (!this.isRunning || !this.ctx) {
      return {
        isRunning: false,
        isCountIn: false,
        countInBeat: 0,
        continuousBeat: 0,
        currentBeatInBar: 0,
        currentSixteenthInBeat: 0,
        activeBarIndex: 0,
        activeSlotIndex: -1,
        angleDeg: computePendulumAngle(0),
      };
    }

    const now = this.ctx.currentTime;
    while (this.eventQueue.length > 0 && this.eventQueue[0].audioTime <= now) {
      this.lastVisualEvent = this.eventQueue.shift() ?? null;
    }

    const cur = this.lastVisualEvent;
    if (!cur) {
      return {
        isRunning: true,
        isCountIn: this.countInEnabled,
        countInBeat: 1,
        continuousBeat: 0,
        currentBeatInBar: 0,
        currentSixteenthInBeat: 0,
        activeBarIndex: this.currentBarIndex,
        activeSlotIndex: -1,
        angleDeg: this.lastAngleDeg,
      };
    }

    // Smooth cosine interpolation between current event and next queued event for silky 60fps swing
    const next = this.eventQueue[0];
    let continuousBeat = cur.continuousBeat;
    if (next && next.audioTime > cur.audioTime) {
      const frac = Math.max(0, Math.min(1, (now - cur.audioTime) / (next.audioTime - cur.audioTime)));
      continuousBeat = cur.continuousBeat + (next.continuousBeat - cur.continuousBeat) * frac;
    } else {
      const dt = Math.max(0, now - cur.audioTime);
      continuousBeat = cur.continuousBeat + dt * (this.bpm / 60);
    }

    const angleDeg = computePendulumAngle(continuousBeat);
    this.lastAngleDeg = angleDeg;

    const currentBeatInBar = cur.isCountIn
      ? cur.countInBeat - 1
      : Math.floor(cur.slotIndex / 4);
    const currentSixteenthInBeat = cur.isCountIn ? 0 : cur.slotIndex % 4;

    return {
      isRunning: true,
      isCountIn: cur.isCountIn,
      countInBeat: cur.countInBeat,
      continuousBeat,
      currentBeatInBar,
      currentSixteenthInBeat,
      activeBarIndex: cur.barIndex,
      activeSlotIndex: cur.slotIndex,
      angleDeg,
    };
  }
}
