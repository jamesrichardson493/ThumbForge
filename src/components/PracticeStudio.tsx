import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Heart,
  RotateCcw,
  Star,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import type {
  AutoRampConfig,
  MetronomeSound,
  SubdivisionMode,
  ThumbLesson,
  VoiceMixMode,
} from '../types/thumb';
import type { AudioVisualSnapshot, ThumbAudioEngine } from '../audio/ThumbAudioEngine';
import { clampBpm, formatTimeMMSS } from '../audio/metronomeMath';
import { PILLAR_MAP } from '../data/routines';
import { PendulumMetronome } from './PendulumMetronome';
import { GuitarProTabView } from './GuitarProTabView';

interface PracticeStudioProps {
  engine: ThumbAudioEngine;
  lesson: ThumbLesson;
  totalLessonCount: number;
  isCompleted: boolean;
  isFavorite: boolean;
  personalBestBpm?: number;
  prevLesson?: ThumbLesson;
  nextLesson?: ThumbLesson;
  onBack: () => void;
  onSelectLesson: (lesson: ThumbLesson) => void;
  onToggleCompleted: () => void;
  onToggleFavorite: () => void;
  onSavePersonalBest: (bpm: number) => void;
  onLogSession: (params: { durationSec: number; maxBpm: number; markCompleted: boolean }) => void;
}

export function PracticeStudio({
  engine,
  lesson,
  totalLessonCount,
  isCompleted,
  isFavorite,
  personalBestBpm,
  prevLesson,
  nextLesson,
  onBack,
  onSelectLesson,
  onToggleCompleted,
  onToggleFavorite,
  onSavePersonalBest,
  onLogSession,
}: PracticeStudioProps) {
  const pillar = PILLAR_MAP[lesson.pillar];

  const [bpm, setBpm] = useState(lesson.startBpm);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState<MetronomeSound>('woodblock');
  const [subdivision, setSubdivision] = useState<SubdivisionMode>('eighth');
  const [swingAmount, setSwingAmount] = useState(lesson.swingAmount ?? 0);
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

  // Elapsed focus timer (counts up while playing; calm manual progression, no auto-jump)
  const [elapsedSec, setElapsedSec] = useState(0);
  const [justMasteredBanner, setJustMasteredBanner] = useState(false);
  const [pbSavedToast, setPbSavedToast] = useState(false);
  const maxBpmReachedRef = useRef(lesson.startBpm);
  const lastNonZeroGuitarVolsRef = useRef<{ bass: number; treble: number }>({
    bass: 0.88,
    treble: 0.88,
  });
  const lastClickVolRef = useRef(0.62);

  // Active playhead updated only when bar or slot transitions (zero 60fps re-renders)
  const [playhead, setPlayhead] = useState<{ bar: number; slot: number }>({ bar: 0, slot: -1 });
  const lastPlayheadRef = useRef<{ bar: number; slot: number }>({ bar: 0, slot: -1 });

  // Clean reset whenever active single lesson changes
  useEffect(() => {
    engine.stop();
    setIsPlaying(false);
    setElapsedSec(0);
    setJustMasteredBanner(false);
    setPbSavedToast(false);
    setLoopBarIndex(null);
    setPlayhead({ bar: 0, slot: -1 });
    lastPlayheadRef.current = { bar: 0, slot: -1 };

    const nextSwing = lesson.swingAmount ?? 0;
    setBpm(lesson.startBpm);
    setSwingAmount(nextSwing);
    engine.setMeasures(lesson.measures);
    engine.setLoopBarIndex(null);
    engine.setBpm(lesson.startBpm);
    engine.setTargetBpm(lesson.targetBpm);
    engine.setSwingAmount(nextSwing);
    maxBpmReachedRef.current = lesson.startBpm;
  }, [engine, lesson]);

  // Keep engine parameters in sync
  useEffect(() => {
    engine.setBpm(bpm);
    maxBpmReachedRef.current = Math.max(maxBpmReachedRef.current, bpm);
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
    if (bassVolume > 0.02) {
      lastNonZeroGuitarVolsRef.current.bass = bassVolume;
    }
  }, [engine, bassVolume]);

  useEffect(() => {
    engine.setTrebleVolume(trebleVolume);
    if (trebleVolume > 0.02) {
      lastNonZeroGuitarVolsRef.current.treble = trebleVolume;
    }
  }, [engine, trebleVolume]);

  useEffect(() => {
    engine.setMetronomeVolume(metronomeVolume);
    if (metronomeVolume > 0.02) {
      lastClickVolRef.current = metronomeVolume;
    }
  }, [engine, metronomeVolume]);

  useEffect(() => {
    engine.setOnBpmRamp((nextBpm) => {
      setBpm(nextBpm);
      maxBpmReachedRef.current = Math.max(maxBpmReachedRef.current, nextBpm);
    });
    return () => engine.setOnBpmRamp(undefined);
  }, [engine]);

  // 1-second elapsed focus timer while playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const flushSessionIfPracticed = useCallback(() => {
    if (elapsedSec >= 15) {
      onLogSession({
        durationSec: elapsedSec,
        maxBpm: Math.max(maxBpmReachedRef.current, bpm),
        markCompleted: false,
      });
    }
  }, [elapsedSec, bpm, onLogSession]);

  const handleBack = useCallback(() => {
    flushSessionIfPracticed();
    engine.stop();
    setIsPlaying(false);
    onBack();
  }, [flushSessionIfPracticed, engine, onBack]);

  const handleNavigateLesson = useCallback(
    (target: ThumbLesson) => {
      flushSessionIfPracticed();
      onSelectLesson(target);
    },
    [flushSessionIfPracticed, onSelectLesson]
  );

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
      setPlayhead({ bar: 0, slot: -1 });
      lastPlayheadRef.current = { bar: 0, slot: -1 };
    } else {
      engine.start();
      setIsPlaying(true);
    }
  }, [isPlaying, engine]);

  const handleRestart = useCallback(() => {
    engine.restart();
    setPlayhead({ bar: 0, slot: -1 });
    lastPlayheadRef.current = { bar: 0, slot: -1 };
  }, [engine]);

  const handleLoopBarChange = (barIdx: number | null) => {
    setLoopBarIndex(barIdx);
    engine.setLoopBarIndex(barIdx);
  };

  const handleMasteryClick = useCallback(() => {
    if (!isCompleted) {
      if (elapsedSec >= 5) {
        onLogSession({
          durationSec: elapsedSec,
          maxBpm: Math.max(maxBpmReachedRef.current, bpm),
          markCompleted: true,
        });
      } else {
        onToggleCompleted();
      }
      engine.playStageChime();
      setJustMasteredBanner(true);
    } else {
      onToggleCompleted();
      setJustMasteredBanner(false);
    }
  }, [isCompleted, elapsedSec, bpm, onLogSession, onToggleCompleted, engine]);

  const handleSavePb = () => {
    onSavePersonalBest(bpm);
    setPbSavedToast(true);
    window.setTimeout(() => setPbSavedToast(false), 1800);
  };

  const handleVisualFrame = useCallback((snap: AudioVisualSnapshot) => {
    const nextBar = snap.isRunning ? snap.activeBarIndex : 0;
    const nextSlot = snap.isRunning && !snap.isCountIn ? snap.activeSlotIndex : -1;
    if (lastPlayheadRef.current.bar !== nextBar || lastPlayheadRef.current.slot !== nextSlot) {
      lastPlayheadRef.current = { bar: nextBar, slot: nextSlot };
      setPlayhead({ bar: nextBar, slot: nextSlot });
    }
  }, []);

  // Keyboard shortcuts matching Single-Lesson Mastery Handoff Guide
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (key === 'c') {
        e.preventDefault();
        handleMasteryClick();
      } else if (e.key === 'ArrowLeft' && prevLesson) {
        e.preventDefault();
        handleNavigateLesson(prevLesson);
      } else if (e.key === 'ArrowRight' && nextLesson) {
        e.preventDefault();
        handleNavigateLesson(nextLesson);
      } else if (e.key === 'ArrowUp' || e.key === ']') {
        e.preventDefault();
        setBpm((prev) => clampBpm(prev + 2));
      } else if (e.key === 'ArrowDown' || e.key === '[') {
        e.preventDefault();
        setBpm((prev) => clampBpm(prev - 2));
      } else if (key === 'r') {
        handleRestart();
      } else if (key === 'g') {
        // Toggle guitar reference audio on/off
        if (bassVolume > 0.02 || trebleVolume > 0.02) {
          setBassVolume(0);
          setTrebleVolume(0);
        } else {
          setBassVolume(lastNonZeroGuitarVolsRef.current.bass || 0.88);
          setTrebleVolume(lastNonZeroGuitarVolsRef.current.treble || 0.88);
        }
      } else if (key === 'm') {
        // Mute / unmute click
        if (metronomeVolume > 0.02) {
          setMetronomeVolume(0);
        } else {
          setMetronomeVolume(lastClickVolRef.current || 0.62);
        }
      } else if (key === 'b') {
        setVoiceMixMode('bass-only');
      } else if (key === 't') {
        setVoiceMixMode('treble-only');
      } else if (key === 'v') {
        setVoiceMixMode('both');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleTogglePlay,
    handleMasteryClick,
    handleNavigateLesson,
    handleRestart,
    prevLesson,
    nextLesson,
    bassVolume,
    trebleVolume,
    metronomeVolume,
  ]);

  const elapsedPct = Math.min(
    100,
    Math.round((elapsedSec / Math.max(1, lesson.recommendedDurationSec)) * 100)
  );
  const canSavePb = bpm > (personalBestBpm ?? 0);

  return (
    <div className="space-y-4">
      {/* Focused Single-Lesson Header */}
      <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4 shadow-xl shadow-black/35">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#241e1a] pb-3">
          {/* Left: Back + Breadcrumb */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#2d2621] bg-[#14100d] px-3 py-1.5 text-xs font-semibold text-[#d6c9bc] transition hover:border-[#fbbf24]/50 hover:text-[#f5efe6]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Lessons</span>
            </button>

            <span className="font-mono text-[11px] font-semibold text-[#a79889]">
              Lesson #{lesson.lessonNumber} of {totalLessonCount}
            </span>

            <span
              className="rounded-md px-2 py-0.5 font-mono text-[10px] font-bold text-[#0d0b0a]"
              style={{ backgroundColor: pillar.accentColor }}
            >
              {pillar.shortLabel}
            </span>

            <span className="hidden text-xs text-[#8e7f72] md:inline">
              {lesson.moduleCode} · {lesson.moduleTitle} ({lesson.partNumber}/4)
            </span>
          </div>

          {/* Right: Prev / Next + Favorite + Primary Mastery Check-Off */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!prevLesson}
                onClick={() => prevLesson && handleNavigateLesson(prevLesson)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#2d2621] bg-[#14100d] px-2.5 py-1.5 text-xs font-semibold text-[#d6c9bc] transition hover:border-[#fbbf24]/50 disabled:opacity-30"
                title="Previous lesson (←)"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Prev</span>
              </button>
              <button
                type="button"
                disabled={!nextLesson}
                onClick={() => nextLesson && handleNavigateLesson(nextLesson)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#2d2621] bg-[#14100d] px-2.5 py-1.5 text-xs font-semibold text-[#d6c9bc] transition hover:border-[#fbbf24]/50 disabled:opacity-30"
                title="Next lesson (→)"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleFavorite}
              className={`rounded-xl border p-2 transition ${
                isFavorite
                  ? 'border-[#fbbf24]/60 bg-[#fbbf24]/15 text-[#fbbf24]'
                  : 'border-[#2d2621] bg-[#14100d] text-[#9c8d7f] hover:text-[#f5efe6]'
              }`}
              title={isFavorite ? 'Remove from saved' : 'Save lesson'}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleMasteryClick}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                isCompleted
                  ? 'border-[#34d399] bg-[#34d399] text-[#0d0b0a] shadow-[0_0_18px_rgba(52,211,153,0.4)] hover:bg-[#6ee7b7]'
                  : 'border-[#34d399]/65 bg-[#34d399]/12 text-[#a7f3d0] hover:bg-[#34d399]/24'
              }`}
              title="Toggle mastery check-off (C)"
            >
              {isCompleted ? (
                <>
                  <Check className="h-4 w-4 stroke-[3]" />
                  <span>Mastered</span>
                </>
              ) : (
                <>
                  <Circle className="h-3.5 w-3.5" />
                  <span>Mark as Mastered</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Title Row + Metadata + Elapsed Focus Timer */}
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold tracking-tight text-[#f5efe6] sm:text-2xl">
              {lesson.title}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-0.5 rounded-md border border-[#2d2621] bg-[#14100d] px-2 py-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3 w-3 ${
                      i < lesson.difficulty
                        ? 'fill-[#fbbf24] text-[#fbbf24]'
                        : 'text-[#3a312a]'
                    }`}
                  />
                ))}
              </span>
              <span className="font-mono text-[11px] text-[#c7b9aa]">
                {lesson.keySignature}
              </span>
              <span className="rounded-md border border-[#34d399]/35 bg-[#34d399]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#a7f3d0]">
                {lesson.thumbPattern}
              </span>
              <span className="font-mono text-[11px] text-[#a79889]">
                Target <span className="font-bold text-[#fde68a]">{lesson.targetBpm} BPM</span>
              </span>
              {personalBestBpm ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#fbbf24]/35 bg-[#fbbf24]/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#fde68a]">
                  <Trophy className="h-3 w-3" />
                  PB {personalBestBpm} BPM
                </span>
              ) : null}
              {canSavePb && (
                <button
                  type="button"
                  onClick={handleSavePb}
                  className="rounded-md border border-[#fbbf24]/60 bg-[#fbbf24]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#fde68a] transition hover:bg-[#fbbf24]/30"
                >
                  {pbSavedToast ? 'PB Saved!' : `Save PB (${bpm})`}
                </button>
              )}
            </div>
          </div>

          {/* Calm Elapsed Focus Timer (no auto-jump) */}
          <div className="flex items-center gap-3 rounded-xl border border-[#2d2621] bg-[#14100d] px-3.5 py-2">
            <Timer className="h-4 w-4 text-[#fbbf24]" />
            <div>
              <div className="text-[9px] font-semibold tracking-[0.14em] text-[#8e7f72] uppercase">
                Focus Elapsed
              </div>
              <div className="tabular-nums font-mono text-base font-bold leading-tight text-[#f5efe6]">
                {formatTimeMMSS(elapsedSec)}{' '}
                <span className="text-[11px] font-normal text-[#8e7f72]">
                  / rec {formatTimeMMSS(lesson.recommendedDurationSec)}
                </span>
              </div>
              <div className="mt-1 h-1 w-28 overflow-hidden rounded-full bg-[#241e1a]">
                <div
                  className="h-full rounded-full bg-[#34d399] transition-all duration-500"
                  style={{ width: `${elapsedPct}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setElapsedSec(0)}
              className="rounded-lg border border-[#2d2621] bg-[#1a1613] p-1.5 text-[#9c8d7f] hover:text-[#f5efe6]"
              title="Reset elapsed timer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Post-Mastery Confirmation Banner */}
      {justMasteredBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#34d399]/60 bg-[#0f241c] px-4 py-3 shadow-lg">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-[#34d399]" />
            <span className="text-sm font-semibold text-[#ecfdf5]">
              Lesson #{lesson.lessonNumber} mastered! Ready for the next drill?
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBack}
              className="rounded-xl border border-[#34d399]/40 bg-[#143026] px-3 py-1.5 text-xs font-semibold text-[#d1fae5] hover:bg-[#1a3e31]"
            >
              Back to Checklist
            </button>
            {nextLesson && (
              <button
                type="button"
                onClick={() => handleNavigateLesson(nextLesson)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#34d399] px-3.5 py-1.5 text-xs font-bold text-[#0d0b0a] hover:bg-[#6ee7b7]"
              >
                <span className="max-w-[240px] truncate">Next: {nextLesson.title}</span>
                <ChevronRight className="h-4 w-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Studio Grid: Pendulum Metronome + Coaching & Dual-Voice Tab */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Exact 150° Sweeping Pendulum Console */}
        <div className="lg:col-span-5 xl:col-span-4">
          <PendulumMetronome
            engine={engine}
            bpm={bpm}
            targetBpm={lesson.targetBpm}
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
            onBpmChange={(next) => setBpm(clampBpm(next))}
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

        {/* Right: Coaching Cue + Speed Presets + Playable Guitar Pro Tab */}
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4 shadow-xl shadow-black/35">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 flex-1">
                <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#fbbf24]" />
                <div className="text-xs leading-relaxed text-[#d6c9bc]">
                  {lesson.focusCue}
                </div>
              </div>

              {/* Speed Presets */}
              <div className="flex items-center gap-1.5">
                {[0.75, 0.85, 1].map((mult) => {
                  const presetBpm = clampBpm(lesson.targetBpm * mult);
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
              </div>
            </div>
          </div>

          <GuitarProTabView
            measures={lesson.measures}
            activeBarIndex={playhead.bar}
            activeSlotIndex={playhead.slot}
            loopBarIndex={loopBarIndex}
            isPlaying={isPlaying}
            onLoopBarChange={handleLoopBarChange}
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
                <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#34d399]">
                  C
                </kbd>{' '}
                Mastered
              </span>
              <span>
                <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#d6c9bc]">
                  ← / →
                </kbd>{' '}
                Prev/Next
              </span>
              <span>
                <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#d6c9bc]">
                  ↑ / ↓
                </kbd>{' '}
                BPM ±2
              </span>
              <span>
                <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#d6c9bc]">
                  R
                </kbd>{' '}
                Restart
              </span>
            </div>
            <span>
              <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#fde68a]">
                G
              </kbd>{' '}
              Guitar •{' '}
              <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#38bdf8]">
                M
              </kbd>{' '}
              Mute Click •{' '}
              <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#34d399]">
                B
              </kbd>
              /
              <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#38bdf8]">
                T
              </kbd>
              /
              <kbd className="rounded bg-[#211b17] px-1.5 py-0.5 font-mono text-[10px] text-[#fbbf24]">
                V
              </kbd>{' '}
              Voice
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
