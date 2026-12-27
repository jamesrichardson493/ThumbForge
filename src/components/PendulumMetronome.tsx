import { useEffect, useMemo, useRef } from 'react';
import {
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AutoRampConfig,
  MetronomeSound,
  SubdivisionMode,
  VoiceMixMode,
} from '../types/thumb';
import {
  clampBpm,
  computeBeatFlash,
  computePendulumAngle,
  computeWeightPosition,
  PENDULUM_MAX_ANGLE_DEG,
  PENDULUM_TOTAL_SWEEP_DEG,
  SIXTEENTH_ARC_ANGLES,
} from '../audio/metronomeMath';
import type { AudioVisualSnapshot, ThumbAudioEngine } from '../audio/ThumbAudioEngine';

interface PendulumMetronomeProps {
  engine: ThumbAudioEngine;
  bpm: number;
  targetBpm?: number;
  isPlaying: boolean;
  sound: MetronomeSound;
  subdivision: SubdivisionMode;
  swingAmount: number;
  countInEnabled: boolean;
  autoRamp: AutoRampConfig;
  voiceMixMode: VoiceMixMode;
  bassVolume: number;
  trebleVolume: number;
  metronomeVolume: number;
  onTogglePlay: () => void;
  onBpmChange: (nextBpm: number) => void;
  onSoundChange: (sound: MetronomeSound) => void;
  onSubdivisionChange: (mode: SubdivisionMode) => void;
  onSwingChange: (amount: number) => void;
  onToggleCountIn: () => void;
  onAutoRampChange: (config: AutoRampConfig) => void;
  onVoiceMixModeChange: (mode: VoiceMixMode) => void;
  onBassVolumeChange: (vol: number) => void;
  onTrebleVolumeChange: (vol: number) => void;
  onMetronomeVolumeChange: (vol: number) => void;
  onRestart?: () => void;
  onVisualFrame?: (snapshot: AudioVisualSnapshot) => void;
}

const SOUND_OPTIONS: { id: MetronomeSound; label: string }[] = [
  { id: 'woodblock', label: 'Wood' },
  { id: 'rimclick', label: 'Rim' },
  { id: 'backbeat-2-4', label: '2&4' },
  { id: 'thumb-pulse', label: 'Thumb' },
  { id: 'muted', label: 'Mute' },
];

const SUBDIVISION_OPTIONS: { id: SubdivisionMode; label: string }[] = [
  { id: 'quarter', label: '1/4' },
  { id: 'eighth', label: '1/8' },
  { id: 'sixteenth', label: '1/16' },
];

const AUTO_RAMP_PRESETS: { id: string; label: string; config: AutoRampConfig }[] = [
  { id: 'off', label: 'Off', config: { enabled: false, bpmStep: 2, everyBars: 4 } },
  { id: '2-4', label: '+2 / 4b', config: { enabled: true, bpmStep: 2, everyBars: 4 } },
  { id: '4-4', label: '+4 / 4b', config: { enabled: true, bpmStep: 4, everyBars: 4 } },
  { id: '2-8', label: '+2 / 8b', config: { enabled: true, bpmStep: 2, everyBars: 8 } },
];

const VOICE_MIX_OPTIONS: { id: VoiceMixMode; label: string; short: string; color: string }[] = [
  { id: 'both', label: 'Both Voices', short: 'Both', color: 'border-[#fbbf24]/50 bg-[#fbbf24]/15 text-[#fde68a]' },
  { id: 'bass-only', label: 'Thumb P Only', short: 'Thumb P', color: 'border-[#34d399]/60 bg-[#34d399]/18 text-[#a7f3d0]' },
  { id: 'treble-only', label: 'Treble Only', short: 'i / m / a', color: 'border-[#38bdf8]/60 bg-[#38bdf8]/18 text-[#bae6fd]' },
];

// Exact SVG geometry centered at pivot (200, 224) for a true 150° sweep (-75° .. +75°)
const PIVOT_X = 200;
const PIVOT_Y = 224;
const ARC_RADIUS = 172;
const ROD_LENGTH = 180;
const SUB_LABELS = ['1', 'e', '&', 'a'] as const;

function polarToSvg(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: PIVOT_X + radius * Math.sin(rad),
    y: PIVOT_Y - radius * Math.cos(rad),
  };
}

function buildArcPath(startDeg: number, endDeg: number, radius: number): string {
  const s = polarToSvg(startDeg, radius);
  const e = polarToSvg(endDeg, radius);
  return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${radius} ${radius} 0 0 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
}

export function PendulumMetronome({
  engine,
  bpm,
  targetBpm,
  isPlaying,
  sound,
  subdivision,
  swingAmount,
  countInEnabled,
  autoRamp,
  voiceMixMode,
  bassVolume,
  trebleVolume,
  metronomeVolume,
  onTogglePlay,
  onBpmChange,
  onSoundChange,
  onSubdivisionChange,
  onSwingChange,
  onToggleCountIn,
  onAutoRampChange,
  onVoiceMixModeChange,
  onBassVolumeChange,
  onTrebleVolumeChange,
  onMetronomeVolumeChange,
  onRestart,
  onVisualFrame,
}: PendulumMetronomeProps) {
  const armRef = useRef<SVGGElement | null>(null);
  const leftGlowRef = useRef<SVGCircleElement | null>(null);
  const rightGlowRef = useRef<SVGCircleElement | null>(null);
  const centerGlowRef = useRef<SVGCircleElement | null>(null);
  const beatDotRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null]);
  const subPillRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null]);
  const countInBadgeRef = useRef<HTMLDivElement | null>(null);
  const tapTimesRef = useRef<number[]>([]);
  const onVisualFrameRef = useRef(onVisualFrame);
  onVisualFrameRef.current = onVisualFrame;

  const ticks = useMemo(() => {
    const items: { angle: number; major: boolean; label?: string }[] = [];
    for (let deg = -PENDULUM_MAX_ANGLE_DEG; deg <= PENDULUM_MAX_ANGLE_DEG; deg += 5) {
      const major = deg % 15 === 0;
      const showLabel = deg === -75 || deg === -45 || deg === 0 || deg === 45 || deg === 75;
      items.push({
        angle: deg,
        major,
        label: showLabel ? (deg === 0 ? '0°' : `${deg > 0 ? '+' : ''}${deg}°`) : undefined,
      });
    }
    return items;
  }, []);

  const sweepArcPath = useMemo(
    () => buildArcPath(-PENDULUM_MAX_ANGLE_DEG, PENDULUM_MAX_ANGLE_DEG, ARC_RADIUS),
    []
  );
  const innerArcPath = useMemo(
    () => buildArcPath(-PENDULUM_MAX_ANGLE_DEG, PENDULUM_MAX_ANGLE_DEG, ARC_RADIUS - 16),
    []
  );
  const leftApex = useMemo(() => polarToSvg(-PENDULUM_MAX_ANGLE_DEG, ARC_RADIUS), []);
  const rightApex = useMemo(() => polarToSvg(PENDULUM_MAX_ANGLE_DEG, ARC_RADIUS), []);
  const centerApex = useMemo(() => polarToSvg(0, ARC_RADIUS), []);
  const eMarker = useMemo(() => polarToSvg(SIXTEENTH_ARC_ANGLES[1], ARC_RADIUS - 28), []);
  const aMarker = useMemo(() => polarToSvg(SIXTEENTH_ARC_ANGLES[3], ARC_RADIUS - 28), []);

  const weightNorm = computeWeightPosition(bpm);
  const bobY = PIVOT_Y - ROD_LENGTH * (1 - weightNorm);

  // Zero-rerender 60fps animation loop updating SVG transforms & LEDs directly via refs
  useEffect(() => {
    let rafId = 0;

    const tick = () => {
      const snap = engine.getVisualSnapshot();
      const angle = snap.isRunning ? snap.angleDeg : computePendulumAngle(0);

      if (armRef.current) {
        armRef.current.setAttribute(
          'transform',
          `rotate(${angle.toFixed(2)} ${PIVOT_X} ${PIVOT_Y})`
        );
      }

      if (snap.isRunning) {
        const flash = computeBeatFlash(snap.continuousBeat, 4);

        if (leftGlowRef.current) {
          leftGlowRef.current.setAttribute(
            'opacity',
            (0.16 + flash.leftIntensity * 0.84).toFixed(2)
          );
          leftGlowRef.current.setAttribute(
            'fill',
            flash.isBeatOne && flash.leftIntensity > 0.12 ? '#34d399' : '#fbbf24'
          );
        }
        if (rightGlowRef.current) {
          rightGlowRef.current.setAttribute(
            'opacity',
            (0.16 + flash.rightIntensity * 0.84).toFixed(2)
          );
          rightGlowRef.current.setAttribute('fill', '#fbbf24');
        }
        if (centerGlowRef.current) {
          centerGlowRef.current.setAttribute(
            'opacity',
            (0.18 + flash.centerIntensity * 0.82).toFixed(2)
          );
        }

        for (let i = 0; i < 4; i++) {
          const el = beatDotRefs.current[i];
          if (!el) continue;
          const active = snap.isCountIn
            ? snap.countInBeat - 1 === i
            : snap.currentBeatInBar === i;
          if (active) {
            el.style.transform = 'scale(1.16)';
            el.style.backgroundColor = snap.isCountIn
              ? '#38bdf8'
              : i === 0
                ? '#34d399'
                : '#fbbf24';
            el.style.color = '#0d0b0a';
            el.style.boxShadow = snap.isCountIn
              ? '0 0 12px rgba(56,189,248,0.85)'
              : i === 0
                ? '0 0 12px rgba(52,211,153,0.85)'
                : '0 0 12px rgba(251,191,36,0.8)';
          } else {
            el.style.transform = 'scale(1)';
            el.style.backgroundColor = '#211b17';
            el.style.color = '#8e7f72';
            el.style.boxShadow = 'none';
          }
        }

        for (let s = 0; s < 4; s++) {
          const el = subPillRefs.current[s];
          if (!el) continue;
          const active = !snap.isCountIn && snap.currentSixteenthInBeat === s;
          if (active) {
            el.style.backgroundColor =
              s === 0
                ? 'rgba(52,211,153,0.22)'
                : s === 2
                  ? 'rgba(56,189,248,0.25)'
                  : 'rgba(251,191,36,0.24)';
            el.style.borderColor =
              s === 0
                ? 'rgba(52,211,153,0.85)'
                : s === 2
                  ? 'rgba(56,189,248,0.85)'
                  : 'rgba(251,191,36,0.85)';
            el.style.color = s === 0 ? '#a7f3d0' : s === 2 ? '#bae6fd' : '#fde68a';
          } else {
            el.style.backgroundColor = '#15110e';
            el.style.borderColor = '#2d2621';
            el.style.color = '#76695e';
          }
        }

        if (countInBadgeRef.current) {
          if (snap.isCountIn) {
            countInBadgeRef.current.textContent = `COUNT-IN  ${snap.countInBeat}`;
            countInBadgeRef.current.style.opacity = '1';
          } else {
            countInBadgeRef.current.style.opacity = '0';
          }
        }
      } else {
        if (leftGlowRef.current) leftGlowRef.current.setAttribute('opacity', '0.18');
        if (rightGlowRef.current) rightGlowRef.current.setAttribute('opacity', '0.18');
        if (centerGlowRef.current) centerGlowRef.current.setAttribute('opacity', '0.2');
        for (let i = 0; i < 4; i++) {
          const el = beatDotRefs.current[i];
          if (!el) continue;
          el.style.transform = 'scale(1)';
          el.style.backgroundColor = '#211b17';
          el.style.color = '#8e7f72';
          el.style.boxShadow = 'none';
        }
        for (let s = 0; s < 4; s++) {
          const el = subPillRefs.current[s];
          if (!el) continue;
          el.style.backgroundColor = '#15110e';
          el.style.borderColor = '#2d2621';
          el.style.color = '#76695e';
        }
        if (countInBadgeRef.current) {
          countInBadgeRef.current.style.opacity = '0';
        }
      }

      onVisualFrameRef.current?.(snap);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [engine]);

  const handleTapTempo = () => {
    const now = performance.now();
    const history = tapTimesRef.current.filter((t) => now - t < 2500);
    history.push(now);
    tapTimesRef.current = history.slice(-5);

    if (history.length >= 2) {
      let sum = 0;
      for (let i = 1; i < history.length; i++) {
        sum += history[i] - history[i - 1];
      }
      const avgMs = sum / (history.length - 1);
      if (avgMs > 180 && avgMs < 2000) {
        onBpmChange(clampBpm(60000 / avgMs));
      }
    }
  };

  return (
    <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4 shadow-2xl shadow-black/45">
      {/* Top Status Row */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-[#34d399] shadow-[0_0_8px_#34d399]" />
          <span className="text-[11px] font-semibold tracking-[0.16em] text-[#a79889] uppercase">
            {PENDULUM_TOTAL_SWEEP_DEG}° Brass Pendulum
          </span>
        </div>
        <div
          ref={countInBadgeRef}
          className="rounded-full border border-[#38bdf8]/40 bg-[#38bdf8]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#bae6fd] transition-opacity"
          style={{ opacity: 0 }}
        >
          COUNT-IN 1
        </div>
      </div>

      {/* Exact 150° Sweeping Pendulum Dial */}
      <div className="relative mx-auto w-full max-w-[380px] rounded-xl border border-[#2d2621] bg-gradient-to-b from-[#14100d] to-[#0e0b09] px-2 pt-3 pb-2">
        <svg viewBox="0 0 400 250" className="block h-auto w-full overflow-visible">
          <defs>
            <linearGradient id="brassRodGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="55%" stopColor="#d99a26" />
              <stop offset="100%" stopColor="#784f12" />
            </linearGradient>
            <linearGradient id="brassBobGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <radialGradient id="pivotCapGrad" cx="35%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="60%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#3b2613" />
            </radialGradient>
            <filter id="beaconGlow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle radial guide wedge spanning exact -75° to +75° */}
          <path
            d={`M ${PIVOT_X} ${PIVOT_Y} L ${leftApex.x.toFixed(1)} ${leftApex.y.toFixed(1)} A ${ARC_RADIUS} ${ARC_RADIUS} 0 0 1 ${rightApex.x.toFixed(1)} ${rightApex.y.toFixed(1)} Z`}
            fill="rgba(251,191,36,0.03)"
          />

          {/* Outer & inner brass calibration arcs */}
          <path
            d={sweepArcPath}
            fill="none"
            stroke="#3a312a"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d={innerArcPath}
            fill="none"
            stroke="#241e1a"
            strokeWidth="1.2"
            strokeDasharray="3 5"
          />

          {/* Degree tick marks every 5° */}
          {ticks.map((t) => {
            const outer = polarToSvg(t.angle, ARC_RADIUS);
            const inner = polarToSvg(t.angle, ARC_RADIUS - (t.major ? 14 : 7));
            const labelPos = polarToSvg(t.angle, ARC_RADIUS + 18);
            return (
              <g key={t.angle}>
                <line
                  x1={inner.x}
                  y1={inner.y}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={t.angle === 0 ? '#38bdf8' : t.major ? '#8a7254' : '#3a312a'}
                  strokeWidth={t.angle === 0 ? 2.2 : t.major ? 1.8 : 1}
                />
                {t.label && (
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={t.angle === 0 ? '#38bdf8' : '#8e7f72'}
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight={t.angle === 0 ? '600' : '400'}
                  >
                    {t.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* e / & / a subdivision markers along arc */}
          <text
            x={eMarker.x}
            y={eMarker.y}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#66584b"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            e
          </text>
          <text
            x={centerApex.x}
            y={centerApex.y + 30}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#38bdf8"
            fontSize="11"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            &amp;
          </text>
          <text
            x={aMarker.x}
            y={aMarker.y}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#66584b"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            a
          </text>

          {/* Left (-75°), Center (0°), Right (+75°) strike beacons */}
          <circle
            ref={leftGlowRef}
            cx={leftApex.x}
            cy={leftApex.y}
            r="9"
            fill="#34d399"
            opacity="0.18"
            filter="url(#beaconGlow)"
          />
          <circle
            ref={rightGlowRef}
            cx={rightApex.x}
            cy={rightApex.y}
            r="9"
            fill="#fbbf24"
            opacity="0.18"
            filter="url(#beaconGlow)"
          />
          <circle
            ref={centerGlowRef}
            cx={centerApex.x}
            cy={centerApex.y}
            r="6.5"
            fill="#38bdf8"
            opacity="0.2"
            filter="url(#beaconGlow)"
          />

          {/* Pendulum Arm (rotated smoothly at 60fps around PIVOT) */}
          <g ref={armRef} transform={`rotate(-75 ${PIVOT_X} ${PIVOT_Y})`}>
            {/* Tapered brass rod */}
            <line
              x1={PIVOT_X}
              y1={PIVOT_Y}
              x2={PIVOT_X}
              y2={PIVOT_Y - ROD_LENGTH}
              stroke="url(#brassRodGrad)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Sliding counterweight bob mapped to BPM */}
            <polygon
              points={`${PIVOT_X - 13},${bobY + 9} ${PIVOT_X + 13},${bobY + 9} ${PIVOT_X + 9},${bobY - 12} ${PIVOT_X - 9},${bobY - 12}`}
              fill="url(#brassBobGrad)"
              stroke="#2b1e10"
              strokeWidth="1.5"
            />
            <line
              x1={PIVOT_X - 8}
              y1={bobY - 2}
              x2={PIVOT_X + 8}
              y2={bobY - 2}
              stroke="#78350f"
              strokeWidth="1.5"
            />
            {/* Glowing tip jewel */}
            <circle
              cx={PIVOT_X}
              cy={PIVOT_Y - ROD_LENGTH}
              r="4.2"
              fill="#fef3c7"
              stroke="#d97706"
              strokeWidth="1.5"
            />
          </g>

          {/* Heavy brass pivot cap & base plate */}
          <path
            d={`M ${PIVOT_X - 38} 244 L ${PIVOT_X + 38} 244 L ${PIVOT_X + 24} ${PIVOT_Y - 2} L ${PIVOT_X - 24} ${PIVOT_Y - 2} Z`}
            fill="#241e1a"
            stroke="#3a312a"
            strokeWidth="1.5"
          />
          <circle
            cx={PIVOT_X}
            cy={PIVOT_Y}
            r="11"
            fill="url(#pivotCapGrad)"
            stroke="#1a120a"
            strokeWidth="2"
          />
          <circle cx={PIVOT_X} cy={PIVOT_Y} r="3.5" fill="#1a120a" />

          {/* Apex beat labels */}
          <text
            x={leftApex.x - 10}
            y={leftApex.y + 24}
            textAnchor="middle"
            fill="#34d399"
            fontSize="9.5"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
          >
            1 • 3
          </text>
          <text
            x={rightApex.x + 10}
            y={rightApex.y + 24}
            textAnchor="middle"
            fill="#fbbf24"
            fontSize="9.5"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
          >
            2 • 4
          </text>
        </svg>

        {/* Beat LEDs & 1 e & a Subdivision Indicators */}
        <div className="mt-1 flex items-center justify-between gap-2 px-2 pb-1">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4].map((num, idx) => (
              <div
                key={num}
                ref={(el) => {
                  beatDotRefs.current[idx] = el;
                }}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#211b17] font-mono text-[11px] font-bold text-[#8e7f72] transition-transform duration-75"
              >
                {num}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1">
            {SUB_LABELS.map((label, s) => (
              <div
                key={label}
                ref={(el) => {
                  subPillRefs.current[s] = el;
                }}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-[#2d2621] bg-[#15110e] font-mono text-[11px] font-semibold text-[#76695e]"
              >
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* BPM Readout & Main Transport */}
      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <span className="tabular-nums font-mono text-4xl font-bold tracking-tight text-[#f5efe6]">
            {bpm}
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-semibold tracking-wider text-[#9c8d7f] uppercase">
              BPM
            </span>
            {targetBpm !== undefined && (
              <span className="font-mono text-[10px] text-[#34d399]">
                Target {targetBpm}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {onRestart && (
            <button
              type="button"
              onClick={onRestart}
              title="Restart from Bar 1 (R)"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2d2621] bg-[#14100d] text-[#c7b9aa] transition hover:border-[#fbbf24]/50 hover:text-[#f5efe6]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onTogglePlay}
            className={`flex h-10 items-center gap-2 rounded-xl px-5 font-semibold transition ${
              isPlaying
                ? 'bg-[#fbbf24] text-[#0d0b0a] shadow-[0_0_18px_rgba(251,191,36,0.45)] hover:bg-[#fcd34d]'
                : 'bg-[#34d399] text-[#0d0b0a] shadow-[0_0_18px_rgba(52,211,153,0.4)] hover:bg-[#6ee7b7]'
            }`}
          >
            {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            <span>{isPlaying ? 'Stop' : 'Play'}</span>
          </button>
        </div>
      </div>

      {/* BPM Stepper + Slider + Tap */}
      <div className="mt-3 space-y-2">
        <input
          type="range"
          min={40}
          max={220}
          value={bpm}
          onChange={(e) => onBpmChange(clampBpm(Number(e.target.value)))}
          className="console-slider w-full"
          aria-label="Tempo BPM"
        />
        <div className="grid grid-cols-5 gap-1.5">
          <button
            type="button"
            onClick={() => onBpmChange(clampBpm(bpm - 5))}
            className="rounded-lg border border-[#2d2621] bg-[#14100d] py-1 font-mono text-xs text-[#c7b9aa] hover:border-[#fbbf24]/40 hover:text-[#f5efe6]"
          >
            -5
          </button>
          <button
            type="button"
            onClick={() => onBpmChange(clampBpm(bpm - 1))}
            className="flex items-center justify-center rounded-lg border border-[#2d2621] bg-[#14100d] py-1 text-[#c7b9aa] hover:border-[#fbbf24]/40 hover:text-[#f5efe6]"
            aria-label="Decrease BPM by 1"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleTapTempo}
            className="rounded-lg border border-[#3a312a] bg-[#211b17] py-1 text-[11px] font-semibold tracking-wider text-[#fde68a] uppercase hover:border-[#fbbf24]/60"
          >
            Tap
          </button>
          <button
            type="button"
            onClick={() => onBpmChange(clampBpm(bpm + 1))}
            className="flex items-center justify-center rounded-lg border border-[#2d2621] bg-[#14100d] py-1 text-[#c7b9aa] hover:border-[#fbbf24]/40 hover:text-[#f5efe6]"
            aria-label="Increase BPM by 1"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onBpmChange(clampBpm(bpm + 5))}
            className="rounded-lg border border-[#2d2621] bg-[#14100d] py-1 font-mono text-xs text-[#c7b9aa] hover:border-[#fbbf24]/40 hover:text-[#f5efe6]"
          >
            +5
          </button>
        </div>
      </div>

      {/* Voice Isolation Mode — Key Fingerstyle Independence Tool */}
      <div className="mt-4 rounded-xl border border-[#2d2621] bg-[#14100d] p-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-[0.14em] text-[#a79889] uppercase">
            Voice Isolation
          </span>
          <span className="font-mono text-[10px] text-[#76695e]">Keys: B / T / V</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {VOICE_MIX_OPTIONS.map((opt) => {
            const active = voiceMixMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onVoiceMixModeChange(opt.id)}
                className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? opt.color
                    : 'border-[#2d2621] bg-[#1a1613] text-[#9c8d7f] hover:text-[#f5efe6]'
                }`}
              >
                {opt.short}
              </button>
            );
          })}
        </div>

        {/* Independent Voice & Click Volume Faders */}
        <div className="mt-2.5 space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-12 text-[10px] font-semibold tracking-wider text-[#34d399] uppercase">
              Thumb
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={bassVolume}
              onChange={(e) => onBassVolumeChange(Number(e.target.value))}
              className="console-slider console-slider-emerald flex-1"
              aria-label="Thumbpick bass volume"
            />
            <span className="w-7 text-right font-mono text-[10px] text-[#9c8d7f]">
              {Math.round(bassVolume * 100)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-12 text-[10px] font-semibold tracking-wider text-[#fbbf24] uppercase">
              Treble
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={trebleVolume}
              onChange={(e) => onTrebleVolumeChange(Number(e.target.value))}
              className="console-slider flex-1"
              aria-label="Treble melody volume"
            />
            <span className="w-7 text-right font-mono text-[10px] text-[#9c8d7f]">
              {Math.round(trebleVolume * 100)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onMetronomeVolumeChange(metronomeVolume > 0 ? 0 : 0.65)}
              className="flex w-12 items-center gap-1 text-[10px] font-semibold tracking-wider text-[#38bdf8] uppercase"
              title="Mute/Unmute click"
            >
              {metronomeVolume > 0 ? (
                <Volume2 className="h-3 w-3" />
              ) : (
                <VolumeX className="h-3 w-3 text-[#76695e]" />
              )}
              <span>Click</span>
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={metronomeVolume}
              onChange={(e) => onMetronomeVolumeChange(Number(e.target.value))}
              className="console-slider console-slider-sky flex-1"
              aria-label="Metronome click volume"
            />
            <span className="w-7 text-right font-mono text-[10px] text-[#9c8d7f]">
              {Math.round(metronomeVolume * 100)}
            </span>
          </div>
        </div>
      </div>

      {/* Sound Kit, Subdivision, Swing, Count-In, Auto-Ramp */}
      <div className="mt-3 space-y-2.5 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold tracking-wider text-[#8e7f72] uppercase">
            Click Kit
          </span>
          <div className="flex flex-wrap justify-end gap-1">
            {SOUND_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSoundChange(opt.id)}
                className={`rounded-md border px-2 py-0.5 font-medium transition ${
                  sound === opt.id
                    ? 'border-[#fbbf24]/60 bg-[#fbbf24]/15 text-[#fde68a]'
                    : 'border-[#2d2621] bg-[#14100d] text-[#9c8d7f] hover:text-[#f5efe6]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold tracking-wider text-[#8e7f72] uppercase">
            Subdiv
          </span>
          <div className="flex items-center gap-1">
            {SUBDIVISION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSubdivisionChange(opt.id)}
                className={`rounded-md border px-2.5 py-0.5 font-mono font-medium transition ${
                  subdivision === opt.id
                    ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#bae6fd]'
                    : 'border-[#2d2621] bg-[#14100d] text-[#9c8d7f] hover:text-[#f5efe6]'
                }`}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onSwingChange(swingAmount > 0.05 ? 0 : 0.26)}
              className={`ml-1 rounded-md border px-2 py-0.5 font-medium transition ${
                swingAmount > 0.05
                  ? 'border-[#fb923c]/60 bg-[#fb923c]/18 text-[#fed7aa]'
                  : 'border-[#2d2621] bg-[#14100d] text-[#9c8d7f] hover:text-[#f5efe6]'
              }`}
              title="Toggle Piedmont/Delta 8th-note swing"
            >
              {swingAmount > 0.05 ? 'Swing' : 'Straight'}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onToggleCountIn}
            className={`rounded-md border px-2 py-0.5 font-medium transition ${
              countInEnabled
                ? 'border-[#34d399]/50 bg-[#34d399]/15 text-[#a7f3d0]'
                : 'border-[#2d2621] bg-[#14100d] text-[#76695e]'
            }`}
          >
            4-Beat Count-In: {countInEnabled ? 'On' : 'Off'}
          </button>

          <div className="flex items-center gap-1">
            <TrendingUp className="mr-0.5 h-3 w-3 text-[#9c8d7f]" />
            {AUTO_RAMP_PRESETS.map((preset) => {
              const active =
                autoRamp.enabled === preset.config.enabled &&
                (!preset.config.enabled ||
                  (autoRamp.bpmStep === preset.config.bpmStep &&
                    autoRamp.everyBars === preset.config.everyBars));
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onAutoRampChange(preset.config)}
                  className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-medium transition ${
                    active
                      ? 'border-[#fbbf24]/60 bg-[#fbbf24]/15 text-[#fde68a]'
                      : 'border-[#2d2621] bg-[#14100d] text-[#8e7f72] hover:text-[#f5efe6]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
