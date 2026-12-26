import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Library,
  Pause,
  Play,
  RotateCcw,
  Star,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  AutoRampConfig,
  MetronomeSound,
  Routine,
  RoutineProgress,
  SubdivisionMode,
  VoiceMixMode,
} from '../types/thumb';
import type { AudioVisualSnapshot, ThumbAudioEngine } from '../audio/ThumbAudioEngine';
import { clampBpm, formatTimeMMSS } from '../audio/metronomeMath';
import { getPillarMeta } from '../data/routines';
import { PendulumMetronome } from './PendulumMetronome';
import { GuitarProTabView } from './GuitarProTabView';

interface PracticeStudioProps {
  engine: ThumbAudioEngine;
  routine: Routine;
  routineProgress?: RoutineProgress;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onOpenLibrary: () => void;
  onCompleteSession: (peakBpm: number, stageBestBpmMap: Record<string, number>) => void;
  onNextRoutine?: () => void;
}

export function PracticeStudio({
  engine,
  routine,
  routineProgress,
  isFavorite,
  onToggleFavorite,
  onOpenLibrary,
  onCompleteSession,
  onNextRoutine,
}: PracticeStudioProps) {
  const [stageIndex, setStageIndex] = useState(0);
  const stage = routine.stages[stageIndex] ?? routine.stages[0];

  const [bpm, setBpm] = useState(stage.startBpm);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState<MetronomeSound>('woodblock');
  const [subdivision, setSubdivision] = useState<SubdivisionMode>('eighth');
  const [swingAmount, setSwingAmount] = useState(stage.swingAmount ?? 0);
  const [countInEnabled, setCountInEnabled] = useState(true);
  const [autoRamp, setAutoRamp] = useState<AutoRampConfig>({
    enabled: false,
    bpmStep: 2,
    everyBars: 4,
  });
  const [voiceMixMode, setVoiceMixMode] = useState<VoiceMixMode>('both');
  const [bassVolume, setBassVolume] = useState(0.88);
  const [trebleVolume, setTrebleVolume] = useState(0.88);
  const [metronomeVolume, setMetronomeVolume] = useState(0.62);
  const [loopBarIndex, setLoopBarIndex] = useState<number | null>(null);

  // Timeboxed 10:00 timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [stageSecondsLeft, setStageSecondsLeft] = useState(stage.durationSeconds);
  const [totalSecondsLeft, setTotalSecondsLeft] = useState(600);
  const [autoAdvanceStages, setAutoAdvanceStages] = useState(true);
  const [sessionComplete, setSessionComplete] = useState(false);

  // Peak BPM tracking during the 10-minute session
  const peakBpmRef = useRef(stage.startBpm);
  const stageBestRef = useRef<Record<string, number>>({ [stage.id]: stage.startBpm });

  // Active playhead position updated only on slot transitions (not 60fps re-renders)
  const [playhead, setPlayhead] = useState<{ bar: number; slot: number }>({ bar: 0, slot: -1 });
  const lastPlayheadRef = useRef<{ bar: number; slot: number }>({ bar: 0, slot: -1 });

  const pillar = getPillarMeta(routine.pillar);

  // Reset when switching routines
  useEffect(() => {
    engine.stop();
    setIsPlaying(false);
    setTimerRunning(false);
    setSessionComplete(false);
    setStageIndex(0);
    setLoopBarIndex(null);
    const first = routine.stages[0];
    setBpm(first.startBpm);
    setSwingAmount(first.swingAmount ?? 0);
    setStageSecondsLeft(first.durationSeconds);
    setTotalSecondsLeft(600);
    peakBpmRef.current = first.startBpm;
    stageBestRef.current = { [first.id]: first.startBpm };
    setPlayhead({ bar: 0, slot: -1 });
    lastPlayheadRef.current = { bar: 0, slot: -1 };
  }, [routine.id, engine]);

  // Keep engine synced with current stage parameters
  useEffect(() => {
    engine.setMeasures(stage.measures);
    engine.setTargetBpm(stage.targetBpm);
    engine.setLoopBarIndex(loopBarIndex);
  }, [engine, stage, loopBarIndex]);

  useEffect(() => {
    engine.setBpm(bpm);
    if (isPlaying) {
      peakBpmRef.current = Math.max(peakBpmRef.current, bpm);
      stageBestRef.current[stage.id] = Math.max(stageBestRef.current[stage.id] ?? 0, bpm);
    }
  }, [engine, bpm, isPlaying, stage.id]);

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

  // Auto-ramp listener via polling engine's internal BPM? Wire callback cleanly via ref
  const handleSelectStage = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(routine.stages.length - 1, nextIndex));
      const targetStage = routine.stages[clamped];
      setStageIndex(clamped);
      setLoopBarIndex(null);
      setBpm(targetStage.startBpm);
      setSwingAmount(targetStage.swingAmount ?? 0);
      setStageSecondsLeft(targetStage.durationSeconds);

      let remaining = 0;
      for (let i = clamped; i < routine.stages.length; i++) {
        remaining += routine.stages[i].durationSeconds;
      }
      setTotalSecondsLeft(remaining);
      setPlayhead({ bar: 0, slot: -1 });
      lastPlayheadRef.current = { bar: 0, slot: -1 };
      engine.setMeasures(targetStage.measures);
      engine.setBpm(targetStage.startBpm);
      engine.setTargetBpm(targetStage.targetBpm);
      engine.setSwingAmount(targetStage.swingAmount ?? 0);
      engine.setLoopBarIndex(null);
      if (isPlaying) {
        engine.restart();
      }
    },
    [routine.stages, engine, isPlaying]
  );

  // 1-second timer countdown synced to practice session
  useEffect(() => {
    if (!timerRunning || sessionComplete) return;
    const id = window.setInterval(() => {
      setTotalSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          engine.stop();
          setIsPlaying(false);
          setSessionComplete(true);
          engine.playStageChime();
          onCompleteSession(peakBpmRef.current, stageBestRef.current);
          return 0;
        }
        return prev - 1;
      });

      setStageSecondsLeft((prev) => {
        if (prev <= 1) {
          if (autoAdvanceStages && stageIndex < routine.stages.length - 1) {
            const nextIdx = stageIndex + 1;
            const nextStage = routine.stages[nextIdx];
            engine.playStageChime();
            setStageIndex(nextIdx);
            setLoopBarIndex(null);
            setBpm(nextStage.startBpm);
            setSwingAmount(nextStage.swingAmount ?? 0);
            engine.setMeasures(nextStage.measures);
            engine.setBpm(nextStage.startBpm);
            engine.setTargetBpm(nextStage.targetBpm);
            engine.setSwingAmount(nextStage.swingAmount ?? 0);
            engine.setLoopBarIndex(null);
            return nextStage.durationSeconds;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [
    timerRunning,
    sessionComplete,
    autoAdvanceStages,
    stageIndex,
    routine.stages,
    engine,
    onCompleteSession,
  ]);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
      setTimerRunning(false);
    } else {
      setSessionComplete(false);
      peakBpmRef.current = Math.max(peakBpmRef.current, bpm);
      stageBestRef.current[stage.id] = Math.max(stageBestRef.current[stage.id] ?? 0, bpm);
      engine.start();
      setIsPlaying(true);
      if (totalSecondsLeft > 0) {
        setTimerRunning(true);
      }
    }
  }, [isPlaying, engine, bpm, stage.id, totalSecondsLeft]);

  const handleRestart = useCallback(() => {
    engine.restart();
    setPlayhead({ bar: 0, slot: -1 });
    lastPlayheadRef.current = { bar: 0, slot: -1 };
  }, [engine]);

  const handleResetTimer = () => {
    engine.stop();
    setIsPlaying(false);
    setTimerRunning(false);
    setSessionComplete(false);
    setStageIndex(0);
    setStageSecondsLeft(routine.stages[0].durationSeconds);
    setTotalSecondsLeft(600);
    setBpm(routine.stages[0].startBpm);
    setSwingAmount(routine.stages[0].swingAmount ?? 0);
  };

  const handleManualComplete = () => {
    engine.stop();
    setIsPlaying(false);
    setTimerRunning(false);
    setSessionComplete(true);
    engine.playStageChime();
    onCompleteSession(peakBpmRef.current, stageBestRef.current);
  };

  const handleVisualFrame = useCallback((snap: AudioVisualSnapshot) => {
    const nextBar = snap.isRunning ? snap.activeBarIndex : 0;
    const nextSlot = snap.isRunning ? snap.activeSlotIndex : -1;
    if (
      lastPlayheadRef.current.bar !== nextBar ||
      lastPlayheadRef.current.slot !== nextSlot
    ) {
      lastPlayheadRef.current = { bar: nextBar, slot: nextSlot };
      setPlayhead({ bar: nextBar, slot: nextSlot });
    }
  }, []);

  // Keyboard shortcuts for hands-on guitar practice
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === '[') {
        setBpm((prev) => clampBpm(prev - 2));
      } else if (e.key === ']') {
        setBpm((prev) => clampBpm(prev + 2));
      } else if (e.key.toLowerCase() === 'r') {
        handleRestart();
      } else if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        const idx = Number(e.key) - 1;
        if (idx < routine.stages.length) handleSelectStage(idx);
      } else if (e.key.toLowerCase() === 'b') {
        setVoiceMixMode('bass-only');
      } else if (e.key.toLowerCase() === 't') {
        setVoiceMixMode('treble-only');
      } else if (e.key.toLowerCase() === 'm') {
        setVoiceMixMode('both');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleRestart, handleSelectStage, routine.stages.length]);

  const elapsedPct = Math.min(100, Math.max(0, ((600 - totalSecondsLeft) / 600) * 100));

  return (
    <div className="space-y-4">
      {/* Routine Header & Timeboxed 10:00 Bar */}
      <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4 shadow-xl shadow-black/35">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span
                className="rounded-md px-2 py-0.5 font-mono text-[11px] font-bold text-[#0d0b0a]"
                style={{ backgroundColor: pillar.accentColor }}
              >
                {routine.code}
              </span>
              <span className="rounded-md border border-[#2d2621] bg-[#14100d] px-2 py-0.5 text-[11px] font-medium text-[#c7b9aa]">
                {pillar.label}
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-md border border-[#2d2621] bg-[#14100d] px-2 py-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3 w-3 ${
                      i < routine.difficulty
                        ? 'fill-[#fbbf24] text-[#fbbf24]'
                        : 'text-[#3a312a]'
                    }`}
                  />
                ))}
              </span>
              <span className="font-mono text-[11px] text-[#9c8d7f]">
                {routine.keySignature}
              </span>
              {routineProgress?.bestBpm ? (
                <span className="rounded-md border border-[#34d399]/35 bg-[#34d399]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#a7f3d0]">
                  PB {routineProgress.bestBpm} BPM
                </span>
              ) : null}
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[#f5efe6] sm:text-2xl">
              {routine.title}
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-[#a79889]">{routine.description}</p>
          </div>

          {/* 10:00 Timebox Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-3 rounded-xl border border-[#2d2621] bg-[#14100d] px-3.5 py-2">
              <Clock className="h-4 w-4 text-[#fbbf24]" />
              <div>
                <div className="text-[9px] font-semibold tracking-[0.14em] text-[#8e7f72] uppercase">
                  10:00 Timebox
                </div>
                <div className="tabular-nums font-mono text-xl font-bold leading-none text-[#f5efe6]">
                  {formatTimeMMSS(totalSecondsLeft)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTimerRunning((v) => !v)}
                className="rounded-lg border border-[#3a312a] bg-[#211b17] p-1.5 text-[#fde68a] hover:border-[#fbbf24]/60"
                title={timerRunning ? 'Pause timer' : 'Resume timer'}
              >
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleResetTimer}
                className="rounded-lg border border-[#2d2621] bg-[#1a1613] p-1.5 text-[#9c8d7f] hover:text-[#f5efe6]"
                title="Reset 10-minute session"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleFavorite}
                className={`rounded-xl border p-2.5 transition ${
                  isFavorite
                    ? 'border-[#fbbf24]/60 bg-[#fbbf24]/15 text-[#fbbf24]'
                    : 'border-[#2d2621] bg-[#14100d] text-[#9c8d7f] hover:text-[#f5efe6]'
                }`}
                title="Save routine to favorites"
              >
                <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onOpenLibrary}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#2d2621] bg-[#14100d] px-3 py-2 text-xs font-semibold text-[#d6c9bc] hover:border-[#fbbf24]/45 hover:text-[#f5efe6]"
              >
                <Library className="h-3.5 w-3.5" />
                <span>Library</span>
              </button>
              <button
                type="button"
                onClick={handleManualComplete}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#34d399]/50 bg-[#34d399]/15 px-3 py-2 text-xs font-semibold text-[#a7f3d0] hover:bg-[#34d399]/25"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Log Done</span>
              </button>
            </div>
          </div>
        </div>

        {/* 10-Minute Overall Progress Bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#241e1a]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#34d399] via-[#fbbf24] to-[#38bdf8] transition-all duration-500"
            style={{ width: `${elapsedPct}%` }}
          />
        </div>

        {/* 4 Progressive Stages Timeline */}
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {routine.stages.map((st, idx) => {
            const active = idx === stageIndex;
            const completed = idx < stageIndex || sessionComplete;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => handleSelectStage(idx)}
                className={`flex flex-col rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-[#fbbf24]/70 bg-[#241d15] shadow-[0_0_16px_rgba(251,191,36,0.12)]'
                    : completed
                      ? 'border-[#34d399]/35 bg-[#121a16] text-[#a7f3d0]'
                      : 'border-[#2d2621] bg-[#14100d] text-[#9c8d7f] hover:border-[#3a312a]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold tracking-wider uppercase">
                    Stage {idx + 1}
                  </span>
                  <span className="font-mono text-[10px]">
                    {active ? formatTimeMMSS(stageSecondsLeft) : formatTimeMMSS(st.durationSeconds)}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-xs font-semibold text-[#f5efe6]">
                  {st.title}
                </div>
                <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[#8e7f72]">
                  <span>
                    {st.startBpm}→{st.targetBpm} BPM
                  </span>
                  {active && (
                    <span className="text-[#fbbf24]">
                      {st.swingAmount ? 'Swing' : 'Straight'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Session Complete Celebration Banner */}
      {sessionComplete && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#34d399]/55 bg-[#0f241c] p-4 shadow-lg">
          <div className="flex items-center gap-3">
            <Sparkles className="h-6 w-6 text-[#34d399]" />
            <div>
              <h2 className="text-base font-bold text-[#ecfdf5]">
                10-Minute Session Logged! ({routine.code})
              </h2>
              <p className="text-xs text-[#a7f3d0]">
                Peak tempo reached: <span className="font-mono font-bold">{peakBpmRef.current} BPM</span>. Streak and personal best updated.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetTimer}
              className="rounded-xl border border-[#34d399]/40 bg-[#143026] px-3 py-1.5 text-xs font-semibold text-[#d1fae5]"
            >
              Repeat Routine
            </button>
            {onNextRoutine && (
              <button
                type="button"
                onClick={onNextRoutine}
                className="inline-flex items-center gap-1 rounded-xl bg-[#34d399] px-3.5 py-1.5 text-xs font-bold text-[#0d0b0a] hover:bg-[#6ee7b7]"
              >
                <span>Next Routine</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Studio Grid: Pendulum Metronome + Tab & Coaching */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: 150° Sweeping Pendulum Console */}
        <div className="lg:col-span-5 xl:col-span-4">
          <PendulumMetronome
            engine={engine}
            bpm={bpm}
            targetBpm={stage.targetBpm}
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
            onRestart={handleRestart}
            onVisualFrame={handleVisualFrame}
          />
        </div>

        {/* Right: Coaching Cue + Guitar Pro Dual-Voice Tab */}
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          {/* Active Stage Coaching Strip */}
          <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4 shadow-xl shadow-black/35">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#fbbf24]/20 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#fde68a] uppercase">
                    Stage {stageIndex + 1} / {routine.stages.length}
                  </span>
                  <span className="rounded-md border border-[#34d399]/35 bg-[#34d399]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#a7f3d0]">
                    {stage.thumbPattern}
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-bold text-[#f5efe6]">{stage.title}</h2>
              </div>

              {/* Speed Presets + Stage Nav */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[0.75, 0.85, 1].map((mult) => {
                  const presetBpm = clampBpm(stage.targetBpm * mult);
                  return (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => setBpm(presetBpm)}
                      className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold transition ${
                        bpm === presetBpm
                          ? 'border-[#fbbf24]/60 bg-[#fbbf24]/18 text-[#fde68a]'
                          : 'border-[#2d2621] bg-[#14100d] text-[#9c8d7f] hover:text-[#f5efe6]'
                      }`}
                    >
                      {mult === 1 ? `100% (${presetBpm})` : `${Math.round(mult * 100)}%`}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={stageIndex === 0}
                  onClick={() => handleSelectStage(stageIndex - 1)}
                  className="rounded-lg border border-[#2d2621] bg-[#14100d] p-1.5 text-[#c7b9aa] hover:border-[#fbbf24]/50 disabled:opacity-30"
                  title="Previous stage"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={stageIndex >= routine.stages.length - 1}
                  onClick={() => handleSelectStage(stageIndex + 1)}
                  className="rounded-lg border border-[#2d2621] bg-[#14100d] p-1.5 text-[#c7b9aa] hover:border-[#fbbf24]/50 disabled:opacity-30"
                  title="Next stage"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-[#2d2621] bg-[#14100d] px-3 py-2.5">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#fbbf24]" />
              <div className="flex-1 text-xs leading-relaxed text-[#d6c9bc]">
                {stage.focusCue}
              </div>
              <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#8e7f72] uppercase">
                <input
                  type="checkbox"
                  checked={autoAdvanceStages}
                  onChange={(e) => setAutoAdvanceStages(e.target.checked)}
                  className="accent-[#34d399]"
                />
                <span>Auto-Next</span>
              </label>
            </div>
          </div>

          {/* Playable Guitar Pro Dual-Voice Tablature */}
          <GuitarProTabView
            measures={stage.measures}
            activeBarIndex={playhead.bar}
            activeSlotIndex={playhead.slot}
            loopBarIndex={loopBarIndex}
            isPlaying={isPlaying}
            onLoopBarChange={setLoopBarIndex}
            onTogglePlay={handleTogglePlay}
          />

          {/* Compact Keyboard Shortcut Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2d2621] bg-[#14100d]/80 px-3.5 py-2 text-[11px] text-[#8e7f72]">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#d6c9bc]">
                  Space
                </kbd>{' '}
                Play/Pause
              </span>
              <span>
                <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#d6c9bc]">
                  [ / ]
                </kbd>{' '}
                BPM ±2
              </span>
              <span>
                <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#d6c9bc]">
                  1–4
                </kbd>{' '}
                Stage
              </span>
              <span>
                <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#d6c9bc]">
                  R
                </kbd>{' '}
                Restart
              </span>
            </div>
            <span>
              <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#34d399]">
                B
              </kbd>{' '}
              Bass •{' '}
              <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#38bdf8]">
                T
              </kbd>{' '}
              Treble •{' '}
              <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#fbbf24]">
                M
              </kbd>{' '}
              Mix
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
