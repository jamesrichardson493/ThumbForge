import { useState } from 'react';
import { Eye, EyeOff, Hand, Pause, Play, Repeat } from 'lucide-react';
import type { GuitarString, TabMeasure, TabNote } from '../types/thumb';
import { STRING_LABELS } from '../data/fretboard';

interface GuitarProTabViewProps {
  measures: TabMeasure[];
  activeBarIndex: number;
  activeSlotIndex: number; // -1 when stopped/count-in, else 0..15
  loopBarIndex: number | null;
  isPlaying: boolean;
  onLoopBarChange: (barIndex: number | null) => void;
  onTogglePlay: () => void;
}

const STRING_ORDER: GuitarString[] = [1, 2, 3, 4, 5, 6];
const COUNT_16_LABELS = [
  '1', 'e', '&', 'a',
  '2', 'e', '&', 'a',
  '3', 'e', '&', 'a',
  '4', 'e', '&', 'a',
];

function measureHasOdd16ths(measure: TabMeasure): boolean {
  for (let slot = 0; slot < 16; slot++) {
    if (slot % 2 === 1 && measure.slots[slot] && measure.slots[slot].length > 0) {
      return true;
    }
  }
  return false;
}

function noteDisplayLabel(note: TabNote): string {
  if (note.technique === 'slap') return 'X';
  if (note.technique === 'harmonic') return `<${note.fret}>`;
  return String(note.fret);
}

function noteTechniqueTag(note: TabNote): string | null {
  switch (note.technique) {
    case 'hammer':
      return 'H';
    case 'pull':
      return 'P';
    case 'slide':
      return '/';
    default:
      return null;
  }
}

/**
 * Dual-Voice Guitar Pro-style SVG rhythmic notation row.
 * - Treble melody voice (i/m/a): Stems UP in warm Brass/Amber (#fbbf24)
 * - Thumbpick bass voice (P):    Stems DOWN in Luthier Emerald (#34d399)
 */
function DualVoiceRhythmSvg({
  measure,
  slotIndices,
  isActiveBar,
  activeSlotIndex,
}: {
  measure: TabMeasure;
  slotIndices: number[];
  isActiveBar: boolean;
  activeSlotIndex: number;
}) {
  const numCols = slotIndices.length;
  const colW = numCols === 8 ? 52 : 34;
  const width = numCols * colW;
  const height = 58;
  const trebleBeamY = 11;
  const trebleHeadY = 27;
  const bassHeadY = 36;
  const bassBeamY = 50;

  const cx = (colIdx: number) => colIdx * colW + colW / 2;

  const hasTreble = (slot: number) =>
    (measure.slots[slot] ?? []).some((n) => n.voice === 'treble');
  const hasBass = (slot: number) =>
    (measure.slots[slot] ?? []).some((n) => n.voice === 'bass');

  const elements: React.ReactNode[] = [];

  // Subtle dashed beat separators
  slotIndices.forEach((slot, colIdx) => {
    if (colIdx > 0 && slot % 4 === 0) {
      elements.push(
        <line
          key={`bsep-${slot}`}
          x1={colIdx * colW}
          y1={4}
          x2={colIdx * colW}
          y2={height - 4}
          stroke="#2d2621"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
      );
    }

    // Active playhead column glow
    const isColActive =
      isActiveBar &&
      activeSlotIndex >= 0 &&
      (numCols === 8
        ? activeSlotIndex === slot || activeSlotIndex === slot + 1
        : activeSlotIndex === slot);

    if (isColActive) {
      elements.push(
        <rect
          key={`hl-${slot}`}
          x={colIdx * colW + 2}
          y={2}
          width={colW - 4}
          height={height - 4}
          rx={4}
          fill="rgba(251,191,36,0.13)"
        />
      );
    }
  });

  // Group beams per beat (4 beats)
  for (let beat = 0; beat < 4; beat++) {
    const beatCols = slotIndices
      .map((slot, colIdx) => ({ slot, colIdx }))
      .filter((item) => Math.floor(item.slot / 4) === beat);

    const trebleHits = beatCols.filter((c) => hasTreble(c.slot));
    const bassHits = beatCols.filter((c) => hasBass(c.slot));

    // TREBLE VOICE (Stems UP — Amber)
    trebleHits.forEach(({ slot, colIdx }) => {
      const notes = (measure.slots[slot] ?? []).filter((n) => n.voice === 'treble');
      const accent = notes.some((n) => n.accent);
      const is16th = notes.some((n) => n.duration16ths === 1);
      const isDotted = notes.some((n) => n.duration16ths === 3 || n.duration16ths === 6);
      const tied = notes.some((n) => n.tieToNext);
      const x = cx(colIdx);
      const isHit =
        isActiveBar &&
        (numCols === 8
          ? activeSlotIndex === slot || activeSlotIndex === slot + 1
          : activeSlotIndex === slot);
      const color = isHit ? '#fef3c7' : '#fbbf24';

      elements.push(
        <g key={`t-${slot}`}>
          <line
            x1={x + 2.5}
            y1={trebleBeamY}
            x2={x + 2.5}
            y2={trebleHeadY}
            stroke={color}
            strokeWidth={isHit ? 2.2 : 1.7}
            strokeLinecap="round"
          />
          <ellipse
            cx={x}
            cy={trebleHeadY}
            rx="3.7"
            ry="2.6"
            fill={color}
            transform={`rotate(-18 ${x} ${trebleHeadY})`}
          />
          {isDotted && <circle cx={x + 7.5} cy={trebleHeadY - 1} r="1.6" fill={color} />}
          {accent && (
            <path
              d={`M ${x - 2} ${trebleBeamY - 8} L ${x + 5.5} ${trebleBeamY - 5.5} L ${x - 2} ${trebleBeamY - 3}`}
              fill="none"
              stroke="#fb923c"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {tied && (
            <path
              d={`M ${x + 4} ${trebleHeadY - 3} Q ${x + colW * 0.55} ${trebleHeadY - 11} ${x + colW} ${trebleHeadY - 3}`}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.2"
              strokeOpacity="0.85"
            />
          )}
          {trebleHits.length === 1 && is16th && (
            <path
              d={`M ${x + 2.5} ${trebleBeamY + 5} Q ${x + 11} ${trebleBeamY + 9} ${x + 7} ${trebleBeamY + 15}`}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.7"
            />
          )}
        </g>
      );
    });

    if (trebleHits.length >= 2) {
      const firstX = cx(trebleHits[0].colIdx) + 2.5;
      const lastX = cx(trebleHits[trebleHits.length - 1].colIdx) + 2.5;
      elements.push(
        <line
          key={`tb-${beat}`}
          x1={firstX}
          y1={trebleBeamY}
          x2={lastX}
          y2={trebleBeamY}
          stroke="#fbbf24"
          strokeWidth="2.8"
          strokeLinecap="square"
        />
      );
      // Secondary 16th beams when adjacent 16th notes exist
      for (let i = 0; i < trebleHits.length; i++) {
        const cur = trebleHits[i];
        const next = trebleHits[i + 1];
        const curDur1 = (measure.slots[cur.slot] ?? []).some(
          (n) => n.voice === 'treble' && n.duration16ths === 1
        );
        if (next && next.slot === cur.slot + 1 && curDur1) {
          elements.push(
            <line
              key={`tb2-${cur.slot}`}
              x1={cx(cur.colIdx) + 2.5}
              y1={trebleBeamY + 5.5}
              x2={cx(next.colIdx) + 2.5}
              y2={trebleBeamY + 5.5}
              stroke="#38bdf8"
              strokeWidth="2.2"
              strokeLinecap="square"
            />
          );
        }
      }
    } else if (trebleHits.length === 1) {
      const only = trebleHits[0];
      const dur = Math.max(
        ...(measure.slots[only.slot] ?? [])
          .filter((n) => n.voice === 'treble')
          .map((n) => n.duration16ths)
      );
      if (dur <= 2) {
        const x = cx(only.colIdx) + 2.5;
        elements.push(
          <path
            key={`tf-${only.slot}`}
            d={`M ${x} ${trebleBeamY} Q ${x + 9} ${trebleBeamY + 3} ${x + 6} ${trebleBeamY + 11}`}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.8"
          />
        );
      }
    }

    // BASS VOICE (Stems DOWN — Emerald)
    bassHits.forEach(({ slot, colIdx }) => {
      const notes = (measure.slots[slot] ?? []).filter((n) => n.voice === 'bass');
      const isSlap = notes.some((n) => n.technique === 'slap');
      const isDotted = notes.some((n) => n.duration16ths === 3 || n.duration16ths === 6);
      const x = cx(colIdx);
      const isHit =
        isActiveBar &&
        (numCols === 8
          ? activeSlotIndex === slot || activeSlotIndex === slot + 1
          : activeSlotIndex === slot);
      const color = isHit ? '#d1fae5' : isSlap ? '#f472b6' : '#34d399';

      elements.push(
        <g key={`b-${slot}`}>
          <line
            x1={x - 2.5}
            y1={bassHeadY}
            x2={x - 2.5}
            y2={bassBeamY}
            stroke={color}
            strokeWidth={isHit ? 2.2 : 1.7}
            strokeLinecap="round"
          />
          {isSlap ? (
            <path
              d={`M ${x - 3.5} ${bassHeadY - 3.5} L ${x + 3.5} ${bassHeadY + 3.5} M ${x + 3.5} ${bassHeadY - 3.5} L ${x - 3.5} ${bassHeadY + 3.5}`}
              stroke={color}
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          ) : (
            <ellipse
              cx={x}
              cy={bassHeadY}
              rx="3.7"
              ry="2.6"
              fill={color}
              transform={`rotate(-18 ${x} ${bassHeadY})`}
            />
          )}
          {isDotted && <circle cx={x + 7.5} cy={bassHeadY - 1} r="1.6" fill={color} />}
        </g>
      );
    });

    if (bassHits.length >= 2) {
      const firstX = cx(bassHits[0].colIdx) - 2.5;
      const lastX = cx(bassHits[bassHits.length - 1].colIdx) - 2.5;
      elements.push(
        <line
          key={`bb-${beat}`}
          x1={firstX}
          y1={bassBeamY}
          x2={lastX}
          y2={bassBeamY}
          stroke="#34d399"
          strokeWidth="2.8"
          strokeLinecap="square"
        />
      );
    }
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="block h-[58px] w-full overflow-visible"
      preserveAspectRatio="none"
    >
      {elements}
    </svg>
  );
}

export function GuitarProTabView({
  measures,
  activeBarIndex,
  activeSlotIndex,
  loopBarIndex,
  isPlaying,
  onLoopBarChange,
  onTogglePlay,
}: GuitarProTabViewProps) {
  const [showFingering, setShowFingering] = useState(true);
  const [showCounts, setShowCounts] = useState(true);

  return (
    <div className="rounded-2xl border border-[#2d2621] bg-[#1a1613]/95 p-4 shadow-2xl shadow-black/45">
      {/* Toolbar Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#2d2621] pb-2.5">
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <span className="font-semibold tracking-[0.14em] text-[#f5efe6] uppercase">
            Guitar Pro Dual-Voice Tab
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#34d399]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#34d399]" />
            Thumbpick Bass (P)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#fbbf24]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#fbbf24]" />
            Treble Melody (i/m/a)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#38bdf8]">
            <span className="h-2.5 w-0.5 rounded-full bg-[#38bdf8]" />
            Pinch Sync
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowFingering((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
              showFingering
                ? 'border-[#34d399]/50 bg-[#34d399]/12 text-[#a7f3d0]'
                : 'border-[#2d2621] bg-[#14100d] text-[#8e7f72]'
            }`}
          >
            <Hand className="h-3 w-3" />
            <span>P/i/m/a</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCounts((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
              showCounts
                ? 'border-[#fbbf24]/50 bg-[#fbbf24]/12 text-[#fde68a]'
                : 'border-[#2d2621] bg-[#14100d] text-[#8e7f72]'
            }`}
          >
            {showCounts ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            <span>Counts</span>
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1 rounded-lg border border-[#3a312a] bg-[#211b17] px-2.5 py-1 text-[11px] font-semibold text-[#f5efe6] hover:border-[#fbbf24]/60"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isPlaying ? 'Pause' : 'Hear'}</span>
          </button>
        </div>
      </div>

      {/* Measure Cards Grid */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {measures.map((measure, barIdx) => {
          const has16ths = measureHasOdd16ths(measure);
          const slotIndices = has16ths
            ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
            : [0, 2, 4, 6, 8, 10, 12, 14];
          const isActiveBar = isPlaying && activeBarIndex === barIdx;
          const isLooped = loopBarIndex === barIdx;

          return (
            <div
              key={barIdx}
              className={`overflow-x-auto rounded-xl border p-3 transition ${
                isLooped
                  ? 'border-[#38bdf8]/65 bg-[#121619]'
                  : isActiveBar
                    ? 'border-[#fbbf24]/60 bg-[#17130f]'
                    : 'border-[#2d2621] bg-[#14100d]'
              }`}
            >
              {/* Measure Header */}
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-semibold text-[#76695e]">
                    BAR {barIdx + 1}
                  </span>
                  <span className="rounded-md border border-[#3a312a] bg-[#211b17] px-2 py-0.5 font-mono text-xs font-bold text-[#fde68a]">
                    {measure.chord}
                  </span>
                  {measure.chordChanges?.map((cc) => (
                    <span
                      key={`${cc.slot}-${cc.label}`}
                      className="rounded-md border border-[#fbbf24]/30 bg-[#fbbf24]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#fcd34d]"
                    >
                      @b{Math.floor(cc.slot / 4) + 1}: {cc.label}
                    </span>
                  ))}
                  {measure.palmMuteBass && (
                    <span className="font-mono text-[10px] font-semibold tracking-wider text-[#34d399]">
                      P.M. ───
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onLoopBarChange(isLooped ? null : barIdx)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
                    isLooped
                      ? 'border-[#38bdf8]/70 bg-[#38bdf8]/20 text-[#bae6fd]'
                      : 'border-[#2d2621] bg-[#1a1613] text-[#8e7f72] hover:border-[#38bdf8]/40 hover:text-[#f5efe6]'
                  }`}
                >
                  <Repeat className="h-3 w-3" />
                  <span>{isLooped ? 'Looping' : 'Loop'}</span>
                </button>
              </div>

              <div className={has16ths ? 'min-w-[520px]' : 'min-w-[380px]'}>
                {/* Dual-Voice Rhythm Staff */}
                <div className="flex items-stretch">
                  <div className="flex w-7 shrink-0 flex-col justify-between py-2 pr-1 text-right font-mono text-[9px] text-[#76695e]">
                    <span className="text-[#fbbf24]">i/m</span>
                    <span className="text-[#34d399]">P</span>
                  </div>
                  <div className="flex-1">
                    <DualVoiceRhythmSvg
                      measure={measure}
                      slotIndices={slotIndices}
                      isActiveBar={isActiveBar}
                      activeSlotIndex={activeSlotIndex}
                    />
                  </div>
                </div>

                {/* 6-String Tablature Grid */}
                <div className="relative mt-0.5 flex">
                  {/* String Tuning Labels */}
                  <div className="flex w-7 shrink-0 flex-col justify-between py-0.5 pr-1.5 text-right font-mono text-[11px] font-semibold text-[#8e7f72]">
                    {STRING_ORDER.map((s) => (
                      <div key={s} className="flex h-[22px] items-center justify-end">
                        <span className={s >= 4 ? 'text-[#34d399]/80' : 'text-[#fbbf24]/80'}>
                          {STRING_LABELS[s]}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Fret Columns */}
                  <div
                    className="relative grid flex-1"
                    style={{ gridTemplateColumns: `repeat(${slotIndices.length}, minmax(0, 1fr))` }}
                  >
                    {/* Horizontal guitar string lines */}
                    {STRING_ORDER.map((s, idx) => (
                      <div
                        key={`strline-${s}`}
                        className="pointer-events-none absolute right-0 left-0 border-t"
                        style={{
                          top: `${idx * 22 + 11}px`,
                          borderColor: s >= 4 ? '#362d26' : '#2d2621',
                          borderTopWidth: s >= 5 ? '1.6px' : '1px',
                        }}
                      />
                    ))}

                    {slotIndices.map((slot) => {
                      const notes = measure.slots[slot] ?? [];
                      const isPlayhead =
                        isActiveBar &&
                        activeSlotIndex >= 0 &&
                        (has16ths
                          ? activeSlotIndex === slot
                          : activeSlotIndex === slot || activeSlotIndex === slot + 1);
                      const hasBassHit = notes.some((n) => n.voice === 'bass');
                      const hasTrebleHit = notes.some((n) => n.voice === 'treble');
                      const isPinch = hasBassHit && hasTrebleHit;
                      const isOffbeatTreble = hasTrebleHit && !hasBassHit && slot % 4 !== 0;

                      return (
                        <div
                          key={slot}
                          className={`relative flex flex-col items-center ${
                            slot % 4 === 0 && slot > 0 ? 'border-l border-[#2d2621]/90' : ''
                          } ${
                            isPlayhead
                              ? 'bg-[#fbbf24]/18 shadow-[inset_0_0_0_1px_rgba(251,191,36,0.45)]'
                              : isOffbeatTreble
                                ? 'bg-[#38bdf8]/[0.04]'
                                : ''
                          }`}
                        >
                          {/* Subtle cyan pinch sync connector */}
                          {isPinch && (
                            <div className="pointer-events-none absolute top-2 bottom-2 left-1/2 w-[1.5px] -translate-x-1/2 bg-[#38bdf8]/40" />
                          )}

                          {STRING_ORDER.map((stringNum) => {
                            const hit = notes.find((n) => n.string === stringNum);
                            return (
                              <div
                                key={stringNum}
                                className="relative z-10 flex h-[22px] w-full items-center justify-center"
                              >
                                {hit && (
                                  <span
                                    className={`inline-flex h-[18px] min-w-[20px] items-center justify-center rounded px-1 font-mono text-[11px] font-bold leading-none shadow-sm ${
                                      hit.technique === 'slap'
                                        ? 'border border-[#f472b6]/70 bg-[#2a1520] text-[#fbcfe8]'
                                        : hit.voice === 'bass'
                                          ? isPlayhead
                                            ? 'bg-[#34d399] text-[#0d0b0a] shadow-[0_0_8px_rgba(52,211,153,0.75)]'
                                            : 'border border-[#34d399]/55 bg-[#0f241c] text-[#a7f3d0]'
                                          : isPlayhead
                                            ? 'bg-[#fbbf24] text-[#0d0b0a] shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                                            : 'border border-[#fbbf24]/55 bg-[#261c0c] text-[#fde68a]'
                                    }`}
                                  >
                                    {noteDisplayLabel(hit)}
                                    {noteTechniqueTag(hit) && (
                                      <sup className="ml-0.5 text-[8px] font-semibold text-[#38bdf8]">
                                        {noteTechniqueTag(hit)}
                                      </sup>
                                    )}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right-Hand Fingering Row (P / i / m / a) */}
                {showFingering && (
                  <div className="mt-1 flex items-center">
                    <div className="w-7 shrink-0 pr-1.5 text-right font-mono text-[9px] text-[#66584b]">
                      RH
                    </div>
                    <div
                      className="grid flex-1"
                      style={{ gridTemplateColumns: `repeat(${slotIndices.length}, minmax(0, 1fr))` }}
                    >
                      {slotIndices.map((slot) => {
                        const notes = measure.slots[slot] ?? [];
                        const fingers = Array.from(new Set(notes.map((n) => n.finger)));
                        return (
                          <div
                            key={`rh-${slot}`}
                            className="flex h-4 items-center justify-center font-mono text-[10px] font-semibold"
                          >
                            {fingers.length > 0 ? (
                              <span
                                className={
                                  fingers.length > 1
                                    ? 'text-[#38bdf8]'
                                    : fingers[0] === 'P'
                                      ? 'text-[#34d399]'
                                      : 'text-[#fbbf24]'
                                }
                              >
                                {fingers.join('+')}
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Subdivision Count Row */}
                {showCounts && (
                  <div className="mt-0.5 flex items-center border-t border-[#241e1a] pt-1">
                    <div className="w-7 shrink-0" />
                    <div
                      className="grid flex-1"
                      style={{ gridTemplateColumns: `repeat(${slotIndices.length}, minmax(0, 1fr))` }}
                    >
                      {slotIndices.map((slot) => {
                        const label = COUNT_16_LABELS[slot];
                        const isDownbeat = slot % 4 === 0;
                        const isAnd = slot % 4 === 2;
                        const isActive =
                          isActiveBar &&
                          activeSlotIndex >= 0 &&
                          (has16ths
                            ? activeSlotIndex === slot
                            : activeSlotIndex === slot || activeSlotIndex === slot + 1);
                        return (
                          <div
                            key={`cnt-${slot}`}
                            className={`text-center font-mono text-[10px] ${
                              isActive
                                ? 'font-bold text-[#fbbf24]'
                                : isDownbeat
                                  ? 'font-bold text-[#d6c9bc]'
                                  : isAnd
                                    ? 'text-[#38bdf8]/80'
                                    : 'text-[#66584b]'
                            }`}
                          >
                            {label}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
