import type { PillarId, PillarMeta, Routine } from '../../types/thumb';
import { PILLAR1_ROUTINES } from './pillar1BoomChick';
import { PILLAR2_ROUTINES } from './pillar2Syncopation';
import { PILLAR3_ROUTINES } from './pillar3Travis';
import { PILLAR4_ROUTINES } from './pillar4Piedmont';
import { PILLAR5_ROUTINES } from './pillar5Polyrhythm';
import { PILLAR6_ROUTINES } from './pillar6Walking';

export const PILLARS: PillarMeta[] = [
  {
    id: 'boom-chick',
    label: 'Boom-Chick & Thumb Anchor',
    shortLabel: 'Boom-Chick',
    codePrefix: 'BC',
    description: 'Palm-muted alternating bass, dead-thumb endurance, wide jumps, and zero-pinch separation.',
    accentColor: '#34d399',
  },
  {
    id: 'syncopation',
    label: 'Syncopation & Offbeat Treble',
    shortLabel: 'Syncopation',
    codePrefix: 'SY',
    description: 'Anticipated "2&" and "4&" pushes, displaced offbeats, double-stops, and 16th-note sparks.',
    accentColor: '#38bdf8',
  },
  {
    id: 'travis',
    label: 'Travis Picking & Americana',
    shortLabel: 'Travis',
    codePrefix: 'TP',
    description: 'Merle Travis cannonball drive, Chet chimes, Tommy pop backbeats, banjo rolls, and walking turnarounds.',
    accentColor: '#fbbf24',
  },
  {
    id: 'piedmont',
    label: 'Piedmont Blues & Ragtime',
    shortLabel: 'Piedmont',
    codePrefix: 'PB',
    description: 'Mississippi John Hurt rolling rags, Freight Train, East Coast swing, and ragtime circle-of-fifths.',
    accentColor: '#fb923c',
  },
  {
    id: 'polyrhythm',
    label: 'Polyrhythms & Dynamics',
    shortLabel: 'Polyrhythm',
    codePrefix: 'PR',
    description: '3-over-2 cross-rhythms, hammer/pull independence, dynamic voice separation, scales, and 5/8 drift.',
    accentColor: '#c084fc',
  },
  {
    id: 'walking',
    label: 'Walking Bass & Modern Style',
    shortLabel: 'Walking',
    codePrefix: 'WM',
    description: '4-to-the-bar jazz walking thumb, bossa clave, contrary-motion counterpoint, and thumb slap.',
    accentColor: '#f472b6',
  },
];

export const ALL_ROUTINES: Routine[] = [
  ...PILLAR1_ROUTINES,
  ...PILLAR2_ROUTINES,
  ...PILLAR3_ROUTINES,
  ...PILLAR4_ROUTINES,
  ...PILLAR5_ROUTINES,
  ...PILLAR6_ROUTINES,
];

export function getRoutineById(id: string): Routine | undefined {
  return ALL_ROUTINES.find((r) => r.id === id);
}

export function getRoutinesByPillar(pillar: PillarId): Routine[] {
  return ALL_ROUTINES.filter((r) => r.pillar === pillar);
}

export function getPillarMeta(pillar: PillarId): PillarMeta {
  return PILLARS.find((p) => p.id === pillar) ?? PILLARS[0];
}
