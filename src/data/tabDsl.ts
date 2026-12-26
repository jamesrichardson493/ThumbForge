import type {
  ChordChangeMarker,
  GuitarString,
  NoteTechnique,
  RightHandFinger,
  TabMeasure,
  TabNote,
} from '../types/thumb';

/**
 * Shorthand tuple for tab notes in routine definitions:
 * [slot, string, fret, options?]
 */
export type NoteEntry = [
  slot: number,
  string: GuitarString,
  fret: number,
  opts?: {
    dur?: number;
    finger?: RightHandFinger;
    tech?: NoteTechnique;
    accent?: boolean;
    tie?: boolean;
  },
];

function defaultTrebleFinger(s: GuitarString): RightHandFinger {
  if (s === 1) return 'a';
  if (s === 2) return 'm';
  return 'i';
}

export interface MeasureSpec {
  chord: string;
  chordChanges?: ChordChangeMarker[];
  palmMuteBass?: boolean;
  bass?: NoteEntry[];
  treble?: NoteEntry[];
}

export function makeMeasure(spec: MeasureSpec): TabMeasure {
  const slots: TabNote[][] = Array.from({ length: 16 }, () => []);
  const pm = spec.palmMuteBass ?? false;

  if (spec.bass) {
    for (const [slot, string, fret, opts] of spec.bass) {
      if (slot < 0 || slot > 15) continue;
      const tech = opts?.tech ?? (pm ? 'pm' : 'normal');
      slots[slot].push({
        string,
        fret: tech === 'slap' ? -1 : fret,
        voice: 'bass',
        finger: opts?.finger ?? 'P',
        duration16ths: opts?.dur ?? 4,
        technique: tech,
        accent: opts?.accent,
        tieToNext: opts?.tie,
      });
    }
  }

  if (spec.treble) {
    for (const [slot, string, fret, opts] of spec.treble) {
      if (slot < 0 || slot > 15) continue;
      const tech = opts?.tech ?? 'normal';
      slots[slot].push({
        string,
        fret: tech === 'slap' ? -1 : fret,
        voice: 'treble',
        finger: opts?.finger ?? defaultTrebleFinger(string),
        duration16ths: opts?.dur ?? 2,
        technique: tech,
        accent: opts?.accent,
        tieToNext: opts?.tie,
      });
    }
  }

  return {
    chord: spec.chord,
    chordChanges: spec.chordChanges,
    palmMuteBass: pm,
    slots,
  };
}

/**
 * Helper to generate standard quarter-note alternating bass on slots 0, 4, 8, 12.
 */
export function altBass(
  s1: GuitarString,
  f1: number,
  s2: GuitarString,
  f2: number,
  s3: GuitarString = s1,
  f3: number = f1,
  s4: GuitarString = s2,
  f4: number = f2
): NoteEntry[] {
  return [
    [0, s1, f1, { dur: 4, accent: true }],
    [4, s2, f2, { dur: 4 }],
    [8, s3, f3, { dur: 4 }],
    [12, s4, f4, { dur: 4 }],
  ];
}

/**
 * Helper for dead-thumb monotonic quarter-note bass on one string/fret.
 */
export function deadBass(s: GuitarString, f: number): NoteEntry[] {
  return [
    [0, s, f, { dur: 4, accent: true }],
    [4, s, f, { dur: 4 }],
    [8, s, f, { dur: 4 }],
    [12, s, f, { dur: 4 }],
  ];
}
