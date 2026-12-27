import type {
  PillarId,
  PillarMeta,
  ProgressState,
  Routine,
  ThumbLesson,
} from '../../types/thumb';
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

export const PILLAR_MAP: Record<PillarId, PillarMeta> = Object.fromEntries(
  PILLARS.map((p) => [p.id, p])
) as Record<PillarId, PillarMeta>;

export const ALL_ROUTINES: Routine[] = [
  ...PILLAR1_ROUTINES,
  ...PILLAR2_ROUTINES,
  ...PILLAR3_ROUTINES,
  ...PILLAR4_ROUTINES,
  ...PILLAR5_ROUTINES,
  ...PILLAR6_ROUTINES,
];

/** Module series metadata alias used for grouping single lessons in the Library. */
export const ALL_MODULES: Routine[] = ALL_ROUTINES;

/**
 * Deterministic flat list of all 120 standalone single-topic lessons (30 series × 4 parts).
 * Every lesson owns one focused screen and can be independently checked off as mastered.
 */
export const ALL_LESSONS: ThumbLesson[] = (() => {
  let num = 1;
  const lessons: ThumbLesson[] = [];
  for (const routine of ALL_ROUTINES) {
    routine.stages.forEach((stage, stageIdx) => {
      lessons.push({
        id: stage.id,
        lessonNumber: num++,
        moduleId: routine.id,
        moduleCode: routine.code,
        moduleTitle: routine.title,
        moduleDescription: routine.description,
        partNumber: (stageIdx + 1) as 1 | 2 | 3 | 4,
        pillar: routine.pillar,
        difficulty: routine.difficulty,
        title: stage.title,
        keySignature: routine.keySignature,
        tuning: routine.tuning,
        startBpm: stage.startBpm,
        targetBpm: stage.targetBpm,
        recommendedDurationSec: stage.durationSeconds,
        swingAmount: stage.swingAmount,
        focusCue: stage.focusCue,
        thumbPattern: stage.thumbPattern,
        measures: stage.measures,
      });
    });
  }
  return lessons;
})();

const LESSON_INDEX_BY_ID = new Map<string, number>(
  ALL_LESSONS.map((lesson, idx) => [lesson.id, idx])
);

export function getRoutineById(id: string): Routine | undefined {
  return ALL_ROUTINES.find((r) => r.id === id);
}

export function getRoutinesByPillar(pillar: PillarId): Routine[] {
  return ALL_ROUTINES.filter((r) => r.pillar === pillar);
}

export function getPillarMeta(pillar: PillarId): PillarMeta {
  return PILLAR_MAP[pillar] ?? PILLARS[0];
}

export function getLessonById(id: string): ThumbLesson | undefined {
  const idx = LESSON_INDEX_BY_ID.get(id);
  return idx !== undefined ? ALL_LESSONS[idx] : undefined;
}

export function getPrevLesson(id: string): ThumbLesson | undefined {
  const idx = LESSON_INDEX_BY_ID.get(id);
  if (idx === undefined || idx <= 0) return undefined;
  return ALL_LESSONS[idx - 1];
}

export function getNextLesson(id: string): ThumbLesson | undefined {
  const idx = LESSON_INDEX_BY_ID.get(id);
  if (idx === undefined || idx >= ALL_LESSONS.length - 1) return undefined;
  return ALL_LESSONS[idx + 1];
}

export function getLessonsForModule(moduleId: string): ThumbLesson[] {
  return ALL_LESSONS.filter((l) => l.moduleId === moduleId);
}

/**
 * Recommends the next single lesson to master:
 * returns the first uncompleted lesson in order, or falls back to the least-recently practiced
 * lesson once all 120 are mastered.
 */
export function pickNextLesson(progress: ProgressState): ThumbLesson {
  const completedSet = new Set(progress.completedLessonIds);
  const nextUncompleted = ALL_LESSONS.find((l) => !completedSet.has(l.id));
  if (nextUncompleted) return nextUncompleted;

  if (progress.sessions.length === 0) return ALL_LESSONS[0];

  const lastPlayed: Record<string, number> = {};
  for (const s of progress.sessions) {
    lastPlayed[s.lessonId] = Math.max(lastPlayed[s.lessonId] ?? 0, s.timestamp);
  }
  return [...ALL_LESSONS].sort(
    (a, b) => (lastPlayed[a.id] ?? 0) - (lastPlayed[b.id] ?? 0)
  )[0];
}
