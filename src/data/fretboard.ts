import type { GuitarString } from '../types/thumb';

/**
 * Standard guitar tuning open-string MIDI values (E2 A2 D3 G3 B3 E4).
 */
export const STANDARD_OPEN_MIDI: Record<GuitarString, number> = {
  6: 40, // E2
  5: 45, // A2
  4: 50, // D3
  3: 55, // G3
  2: 59, // B3
  1: 64, // E4
};

export const STRING_LABELS: Record<GuitarString, string> = {
  1: 'e',
  2: 'B',
  3: 'G',
  4: 'D',
  5: 'A',
  6: 'E',
};

export function getMidiNote(string: GuitarString, fret: number): number {
  return STANDARD_OPEN_MIDI[string] + Math.max(0, fret);
}

export interface LabChordPreset {
  id: string;
  label: string;
  altBass: [
    { string: GuitarString; fret: number },
    { string: GuitarString; fret: number },
    { string: GuitarString; fret: number },
    { string: GuitarString; fret: number },
  ];
  deadThumb: { string: GuitarString; fret: number };
  walkingBass: [
    { string: GuitarString; fret: number },
    { string: GuitarString; fret: number },
    { string: GuitarString; fret: number },
    { string: GuitarString; fret: number },
  ];
  /** Default frets on strings [1, 2, 3] (high E, B, G) for the treble melody grid. */
  trebleFrets: Record<1 | 2 | 3, number>;
}

export const LAB_CHORD_PRESETS: Record<string, LabChordPreset> = {
  C: {
    id: 'C',
    label: 'C Major',
    altBass: [
      { string: 5, fret: 3 },
      { string: 4, fret: 2 },
      { string: 6, fret: 3 },
      { string: 4, fret: 2 },
    ],
    deadThumb: { string: 5, fret: 3 },
    walkingBass: [
      { string: 5, fret: 3 },
      { string: 4, fret: 0 },
      { string: 4, fret: 2 },
      { string: 4, fret: 3 },
    ],
    trebleFrets: { 1: 0, 2: 1, 3: 0 },
  },
  G: {
    id: 'G',
    label: 'G Major',
    altBass: [
      { string: 6, fret: 3 },
      { string: 4, fret: 0 },
      { string: 5, fret: 2 },
      { string: 4, fret: 0 },
    ],
    deadThumb: { string: 6, fret: 3 },
    walkingBass: [
      { string: 6, fret: 3 },
      { string: 5, fret: 0 },
      { string: 5, fret: 2 },
      { string: 4, fret: 0 },
    ],
    trebleFrets: { 1: 3, 2: 0, 3: 0 },
  },
  Am: {
    id: 'Am',
    label: 'A Minor',
    altBass: [
      { string: 5, fret: 0 },
      { string: 4, fret: 2 },
      { string: 6, fret: 0 },
      { string: 4, fret: 2 },
    ],
    deadThumb: { string: 5, fret: 0 },
    walkingBass: [
      { string: 5, fret: 0 },
      { string: 5, fret: 2 },
      { string: 5, fret: 3 },
      { string: 4, fret: 0 },
    ],
    trebleFrets: { 1: 0, 2: 1, 3: 2 },
  },
  E: {
    id: 'E',
    label: 'E Major',
    altBass: [
      { string: 6, fret: 0 },
      { string: 4, fret: 2 },
      { string: 5, fret: 2 },
      { string: 4, fret: 2 },
    ],
    deadThumb: { string: 6, fret: 0 },
    walkingBass: [
      { string: 6, fret: 0 },
      { string: 6, fret: 2 },
      { string: 6, fret: 4 },
      { string: 5, fret: 2 },
    ],
    trebleFrets: { 1: 0, 2: 0, 3: 1 },
  },
  A: {
    id: 'A',
    label: 'A Major',
    altBass: [
      { string: 5, fret: 0 },
      { string: 4, fret: 2 },
      { string: 6, fret: 0 },
      { string: 4, fret: 2 },
    ],
    deadThumb: { string: 5, fret: 0 },
    walkingBass: [
      { string: 5, fret: 0 },
      { string: 5, fret: 2 },
      { string: 5, fret: 4 },
      { string: 4, fret: 2 },
    ],
    trebleFrets: { 1: 0, 2: 2, 3: 2 },
  },
  D: {
    id: 'D',
    label: 'D Major',
    altBass: [
      { string: 4, fret: 0 },
      { string: 5, fret: 0 },
      { string: 6, fret: 2 },
      { string: 5, fret: 0 },
    ],
    deadThumb: { string: 4, fret: 0 },
    walkingBass: [
      { string: 4, fret: 0 },
      { string: 4, fret: 2 },
      { string: 4, fret: 4 },
      { string: 5, fret: 0 },
    ],
    trebleFrets: { 1: 2, 2: 3, 3: 2 },
  },
};
