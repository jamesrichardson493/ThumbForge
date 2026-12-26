import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Trash2, Wand2 } from 'lucide-react';
import type {
  AutoRampConfig,
  MetronomeSound,
  SubdivisionMode,
  TabMeasure,
  VoiceMixMode,
} from '../types/thumb';
import type { AudioVisualSnapshot, ThumbAudioEngine } from '../audio/ThumbAudioEngine';
import { LAB_CHORD_PRESETS } from '../data/fretboard';
import { makeMeasure, type NoteEntry } from '../data/tabDsl';
import { PendulumMetronome } from './PendulumMetronome';
import { GuitarProTabView } from './GuitarProTabView';

type BassPatternId = 'travis' | 'dead' | 'bossa' | 'walking';

interface LabPreset {
  id: string;
  label: string;
  chord: string;
  bassPattern: BassPatternId;
  palmMute: boolean;
  swing: number;
  bpm: number;
  grid: Record<1 | 2 | 3, number[]>;
}

const LAB_PRESETS: LabPreset[] = [
  {
    id: 'classic-travis',
    label: 'Classic Travis',
    chord: 'C',
    bassPattern: 'travis',
    palmMute: true,
    swing: 0,
    bpm: 92,
    grid: { 1: [0, 14], 2: [6], 3: [10] },
  },
  {
    id: 'anti-pinch',
    label: 'Anti-Pinch Offbeats',
    chord: 'G',
    bassPattern: 'travis',
    palmMute: true,
    swing: 0,
    bpm: 88,
    grid: { 1: [6, 14], 2: [2, 10], 3: [] },
  },
  {
    id: 'three-over-two',
    label: '3-Over-2 Cross-Rhythm',
    chord: 'Am',
    bassPattern: 'travis',
    palmMute: true,
    swing: 0,
    bpm: 84,
    grid: { 1: [0, 6, 12], 2: [2, 8, 14], 3: [4, 10] },
  },
  {
    id: 'bossa-clave',
    label: 'Bossa Clave',
    chord: 'C',
    bassPattern: 'bossa',
    palmMute: false,
    swing: 0,
    bpm: 96,
    grid: { 1: [6], 2: [0, 6, 12], 3: [0, 6, 12] },
  },
];

const COUNT_16 = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'];

interface IndependenceLabViewProps {
  engine: ThumbAudioEngine;
}

export function IndependenceLabView({ engine }: IndependenceLabViewProps) {
  const [chordKey, setChordKey] = useState('C');
  const [bassPattern, setBassPattern] = useState<BassPatternId>('travis');
  const [palmMute, setPalmMute] = useState(true);
  const [grid, setGrid] = useState<Record<1 | 2 | 3, number[]>>({
    1: [0, 14],
    2: [6],
    3: [10],
  });

  const [bpm, setBpm] = useState(90);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState<MetronomeSound>('woodblock');
  const [subdivision, setSubdivision] = useState<SubdivisionMode>('eighth');
  const [swingAmount, setSwingAmount] = useState(0);
  const [countInEnabled, setCountInEnabled] = useState(true);
  const [autoRamp, setAutoRamp] = useState<AutoRampConfig>({
    enabled: false,
    bpmStep: 2,
    everyBars: 4,
  });
  const [voiceMixMode, setVoiceMixMode] = useState<VoiceMixMode>('both');
  const [bassVolume, setBassVolume] = useState(0.88);
  const [trebleVolume, setTrebleVolume] = useState(0.88);
  const [metronomeVolume, setMetronomeVolume] = useState(0.6);
  const [playheadSlot, setPlayheadSlot] = useState(-1);
  const lastSlotRef = useRef(-1);

  const measure: TabMeasure = useMemo(() => {
    const preset = LAB_CHORD_PRESETS[chordKey] ?? LAB_CHORD_PRESETS.C;
    let bassEntries: NoteEntry[];
    if (bassPattern === 'dead') {
      bassEntries = [
        [0, preset.deadThumb.string, preset.deadThumb.fret, { dur: 4, accent: true }],
        [4, preset.deadThumb.string, preset.deadThumb.fret, { dur: 4 }],
        [8, preset.deadThumb.string, preset.deadThumb.fret, { dur: 4 }],
        [12, preset.deadThumb.string, preset.deadThumb.fret, { dur: 4 }],
      ];
    } else if (bassPattern === 'bossa') {
      bassEntries = [
        [0, preset.altBass[0].string, preset.altBass[0].fret, { dur: 6, accent: true }],
        [6, preset.altBass[0].string, preset.altBass[0].fret, { dur: 2 }],
        [8, preset.altBass[2].string, preset.altBass[2].fret, { dur: 6, accent: true }],
        [14, preset.altBass[2].string, preset.altBass[2].fret, { dur: 2 }],
      ];
    } else if (bassPattern === 'walking') {
      bassEntries = preset.walkingBass.map((b, i) => [
        i * 4,
        b.string,
        b.fret,
        { dur: 4, accent: i === 0 },
      ]);
    } else {
      bassEntries = preset.altBass.map((b, i) => [
        i * 4,
        b.string,
        b.fret,
        { dur: 4, accent: i === 0 },
      ]);
    }

    const trebleEntries: NoteEntry[] = [];
    ([1, 2, 3] as const).forEach((s) => {
      const fret = preset.trebleFrets[s];
      for (const slot of grid[s]) {
        trebleEntries.push([
          slot,
          s,
          fret,
          { dur: slot % 2 === 1 ? 1 : 2, accent: slot % 4 === 2 },
        ]);
      }
    });

    return makeMeasure({
      chord: preset.id,
      palmMuteBass: palmMute,
      bass: bassEntries,
      treble: trebleEntries,
    });
  }, [chordKey, bassPattern, palmMute, grid]);

  useEffect(() => {
    engine.setMeasures([measure]);
    engine.setLoopBarIndex(0);
  }, [engine, measure]);

  useEffect(() => {
    engine.setBpm(bpm);
  }, [engine, bpm]);
  useEffect(() => {
    engine.setSound(sound);
  }, [engine, sound]);
  useEffect(() => {
    engine.setSubdivision(subdivision);
  }, [engine, subdivision]);
  useEffect(() => {
    engine.setSwingAmount(swingAmount);
  }, [engine, swingAmount]);
  useEffect(() => {
    engine.setCountInEnabled(countInEnabled);
  }, [engine, countInEnabled]);
  useEffect(() => {
    engine.setAutoRamp(autoRamp);
  }, [engine, autoRamp]);
  useEffect(() => {
    engine.setVoiceMixMode(voiceMixMode);
  }, [engine, voiceMixMode]);
  useEffect(() => {
    engine.setBassVolume(bassVolume);
  }, [engine, bassVolume]);
  useEffect(() => {
    engine.setTrebleVolume(trebleVolume);
  }, [engine, trebleVolume]);
  useEffect(() => {
    engine.setMetronomeVolume(metronomeVolume);
  }, [engine, metronomeVolume]);

  useEffect(() => {
    engine.setOnBpmRamp((nextBpm) => setBpm(nextBpm));
    return () => engine.setOnBpmRamp(undefined);
  }, [engine]);

  useEffect(() => {
    return () => {
      engine.stop();
    };
  }, [engine]);

  const toggleCell = (string: 1 | 2 | 3, slot: number) => {
    setGrid((prev) => {
      const exists = prev[string].includes(slot);
      return {
        ...prev,
        [string]: exists
          ? prev[string].filter((s) => s !== slot)
          : [...prev[string], slot].sort((a, b) => a - b),
      };
    });
  };

  const applyPreset = (p: LabPreset) => {
    setChordKey(p.chord);
    setBassPattern(p.bassPattern);
    setPalmMute(p.palmMute);
    setSwingAmount(p.swing);
    setBpm(p.bpm);
    setGrid(p.grid);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
    } else {
      engine.start();
      setIsPlaying(true);
    }
  };

  const handleVisualFrame = useCallback((snap: AudioVisualSnapshot) => {
    const s = snap.isRunning ? snap.activeSlotIndex : -1;
    if (lastSlotRef.current !== s) {
      lastSlotRef.current = s;
      setPlayheadSlot(s);
    }
  }, []);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: 150° Sweeping Metronome */}
      <div className="lg:col-span-5 xl:col-span-4">
        <PendulumMetronome
          engine={engine}
          bpm={bpm}
          isPlaying={isPlaying}
          sound={sound}
          subdivision={subdivision}
          swingAmount={swingAmount}
          countInEnabled={countInEnabled}
          autoRamp={autoRamp}
          voiceMixMode={voiceMixMode}
          bassVolume={bassVolume}
          trebleVolume={trebleVolume}
          metronomeVolume={metronomeVolume}
          onTogglePlay={handleTogglePlay}
          onBpmChange={setBpm}
          onSoundChange={setSound}
          onSubdivisionChange={setSubdivision}
          onSwingChange={setSwingAmount}
          onToggleCountIn={() => setCountInEnabled((v) => !v)}
          onAutoRampChange={setAutoRamp}
          onVoiceMixModeChange={setVoiceMixMode}
          onBassVolumeChange={setBassVolume}
          onTrebleVolumeChange={setTrebleVolume}
          onMetronomeVolumeChange={setMetronomeVolume}
          onRestart={() => engine.restart()}
          onVisualFrame={handleVisualFrame}
        />
      </div>

      {/* Right: Custom Groove Matrix + Live Guitar Pro Tab */}
      <div className="space-y-4 lg:col-span-7 xl:col-span-8">
        <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4 shadow-xl shadow-black/35">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wand2 className="h-4 w-4 text-[#fbbf24]" />
              <h2 className="text-lg font-bold text-[#f5efe6]">
                Custom Independence Lab
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {LAB_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="rounded-lg border border-[#2d2621] bg-[#14100d] px-2.5 py-1 text-[11px] font-medium text-[#d6c9bc] hover:border-[#fbbf24]/50 hover:text-[#fde68a]"
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setGrid({ 1: [], 2: [], 3: [] })}
                className="inline-flex items-center gap-1 rounded-lg border border-[#2d2621] bg-[#14100d] px-2 py-1 text-[11px] text-[#9c8d7f] hover:text-[#f87171]"
                title="Clear treble notes"
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            </div>
          </div>

          {/* Chord + Bass Pattern Controls */}
          <div className="mb-4 flex flex-wrap items-center gap-4 rounded-xl border border-[#2d2621] bg-[#14100d] p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[10px] font-semibold tracking-wider text-[#8e7f72] uppercase">
                Chord
              </span>
              {Object.keys(LAB_CHORD_PRESETS).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setChordKey(key)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs font-bold transition ${
                    chordKey === key
                      ? 'border-[#fbbf24]/70 bg-[#fbbf24]/20 text-[#fde68a]'
                      : 'border-[#2d2621] bg-[#1a1613] text-[#9c8d7f] hover:text-[#f5efe6]'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[10px] font-semibold tracking-wider text-[#34d399] uppercase">
                Thumb
              </span>
              {(
                [
                  { id: 'travis', label: 'Alt Travis' },
                  { id: 'dead', label: 'Dead Thumb' },
                  { id: 'bossa', label: 'Bossa Dotted' },
                  { id: 'walking', label: 'Walking' },
                ] as { id: BassPatternId; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBassPattern(opt.id)}
                  className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                    bassPattern === opt.id
                      ? 'border-[#34d399]/70 bg-[#34d399]/20 text-[#a7f3d0]'
                      : 'border-[#2d2621] bg-[#1a1613] text-[#9c8d7f] hover:text-[#f5efe6]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPalmMute((v) => !v)}
                className={`ml-1 rounded-md border px-2 py-1 font-mono text-[10px] font-bold ${
                  palmMute
                    ? 'border-[#34d399]/60 bg-[#34d399]/15 text-[#a7f3d0]'
                    : 'border-[#2d2621] bg-[#1a1613] text-[#76695e]'
                }`}
              >
                P.M.: {palmMute ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Interactive 3-String x 16-Slot Treble Melody Matrix */}
          <div className="overflow-x-auto">
            <div className="min-w-[540px] space-y-1.5">
              <div className="grid grid-cols-[54px_repeat(16,minmax(0,1fr))] gap-1 text-center font-mono text-[10px]">
                <div />
                {COUNT_16.map((lbl, idx) => (
                  <div
                    key={idx}
                    className={
                      playheadSlot === idx
                        ? 'font-bold text-[#fbbf24]'
                        : idx % 4 === 0
                          ? 'font-bold text-[#d6c9bc]'
                          : idx % 4 === 2
                            ? 'text-[#38bdf8]'
                            : 'text-[#66584b]'
                    }
                  >
                    {lbl}
                  </div>
                ))}
              </div>

              {([1, 2, 3] as const).map((strNum) => {
                const label = strNum === 1 ? 'e (a)' : strNum === 2 ? 'B (m)' : 'G (i)';
                return (
                  <div
                    key={strNum}
                    className="grid grid-cols-[54px_repeat(16,minmax(0,1fr))] items-center gap-1"
                  >
                    <div className="font-mono text-[11px] font-semibold text-[#fbbf24]">
                      {label}
                    </div>
                    {Array.from({ length: 16 }).map((_, slot) => {
                      const active = grid[strNum].includes(slot);
                      const isHead = playheadSlot === slot;
                      const isDownbeat = slot % 4 === 0;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => toggleCell(strNum, slot)}
                          className={`h-8 rounded-md border transition ${
                            active
                              ? isHead
                                ? 'border-[#fef3c7] bg-[#fbbf24] shadow-[0_0_12px_rgba(251,191,36,0.75)]'
                                : 'border-[#fbbf24]/70 bg-[#fbbf24]/25 hover:bg-[#fbbf24]/40'
                              : isHead
                                ? 'border-[#fbbf24]/50 bg-[#261d13]'
                                : isDownbeat
                                  ? 'border-[#3a312a] bg-[#1a1613] hover:border-[#fbbf24]/40'
                                  : 'border-[#241e1a] bg-[#14100d] hover:border-[#fbbf24]/35'
                          }`}
                          aria-label={`String ${strNum} slot ${slot + 1}`}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-[#8e7f72]">
            Click any cell to toggle treble plucks against the thumbpick bass pattern. Your custom bar updates and plays live below.
          </p>
        </div>

        {/* Live Rendered Guitar Pro Tab */}
        <GuitarProTabView
          measures={[measure]}
          activeBarIndex={0}
          activeSlotIndex={playheadSlot}
          loopBarIndex={0}
          isPlaying={isPlaying}
          onLoopBarChange={() => {}}
          onTogglePlay={handleTogglePlay}
        />
      </div>
    </div>
  );
}
