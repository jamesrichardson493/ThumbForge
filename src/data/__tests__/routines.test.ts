import { describe, expect, it } from 'vitest';
import {
  ALL_LESSONS,
  ALL_MODULES,
  ALL_ROUTINES,
  getLessonById,
  getLessonsForModule,
  getNextLesson,
  getPrevLesson,
  pickNextLesson,
  PILLARS,
} from '../routines';
import { createEmptyProgress, recordLessonSession } from '../../utils/storage';

describe('ThumbForge 30 series & 120 standalone single lessons', () => {
  it('contains exactly 30 routines (5 per pillar) with unique IDs and codes', () => {
    expect(ALL_ROUTINES).toHaveLength(30);
    expect(ALL_MODULES).toHaveLength(30);
    const ids = new Set(ALL_ROUTINES.map((r) => r.id));
    const codes = new Set(ALL_ROUTINES.map((r) => r.code));
    expect(ids.size).toBe(30);
    expect(codes.size).toBe(30);

    for (const pillar of PILLARS) {
      const count = ALL_ROUTINES.filter((r) => r.pillar === pillar.id).length;
      expect(count).toBe(5);
    }
  });

  it('flattens cleanly into 120 sequential single lessons (20 per pillar, 4 per module)', () => {
    expect(ALL_LESSONS).toHaveLength(120);
    const ids = new Set(ALL_LESSONS.map((l) => l.id));
    expect(ids.size).toBe(120);

    ALL_LESSONS.forEach((lesson, idx) => {
      expect(lesson.lessonNumber).toBe(idx + 1);
      expect(lesson.partNumber).toBeGreaterThanOrEqual(1);
      expect(lesson.partNumber).toBeLessThanOrEqual(4);
      expect(lesson.measures.length).toBeGreaterThan(0);
    });

    for (const pillar of PILLARS) {
      expect(ALL_LESSONS.filter((l) => l.pillar === pillar.id)).toHaveLength(20);
    }

    for (const mod of ALL_MODULES) {
      expect(getLessonsForModule(mod.id)).toHaveLength(4);
    }
  });

  it('supports boundary-safe lookup, prev, and next helpers', () => {
    const first = ALL_LESSONS[0];
    const second = ALL_LESSONS[1];
    const last = ALL_LESSONS[ALL_LESSONS.length - 1];

    expect(getLessonById(first.id)?.id).toBe(first.id);
    expect(getLessonById('does-not-exist')).toBeUndefined();
    expect(getPrevLesson(first.id)).toBeUndefined();
    expect(getNextLesson(first.id)?.id).toBe(second.id);
    expect(getPrevLesson(second.id)?.id).toBe(first.id);
    expect(getNextLesson(last.id)).toBeUndefined();
  });

  it('pickNextLesson selects first uncompleted lesson, then least-recently practiced', () => {
    let progress = createEmptyProgress();
    expect(pickNextLesson(progress).id).toBe(ALL_LESSONS[0].id);

    progress = {
      ...progress,
      completedLessonIds: [ALL_LESSONS[0].id, ALL_LESSONS[1].id],
    };
    expect(pickNextLesson(progress).id).toBe(ALL_LESSONS[2].id);

    // Mark all 120 completed with lesson #1 oldest and #2 newer
    progress = {
      ...createEmptyProgress(),
      completedLessonIds: ALL_LESSONS.map((l) => l.id),
    };
    const baseTime = Date.UTC(2026, 11, 20, 12, 0, 0);
    for (let i = 0; i < ALL_LESSONS.length; i++) {
      const ts = i === 1 ? baseTime : baseTime + (i + 1) * 1000;
      progress = recordLessonSession(progress, {
        lessonId: ALL_LESSONS[i].id,
        durationSec: 60,
        maxBpm: 90,
        markCompleted: true,
        now: new Date(ts),
      });
    }
    expect(pickNextLesson(progress).id).toBe(ALL_LESSONS[1].id);
  });

  it('timeboxes every parent series to 600 seconds with monotonically rising targetBpm', () => {
    for (const routine of ALL_ROUTINES) {
      expect(routine.stages).toHaveLength(4);
      const total = routine.stages.reduce((acc, s) => acc + s.durationSeconds, 0);
      expect(total).toBe(600);

      let prevTarget = 0;
      for (const stage of routine.stages) {
        expect(stage.startBpm).toBeLessThanOrEqual(stage.targetBpm);
        expect(stage.targetBpm).toBeGreaterThanOrEqual(prevTarget);
        prevTarget = stage.targetBpm;
      }
    }
  });

  it('contains only valid 16-slot measures, strings (1..6), and frets (0..22 or -1 slap)', () => {
    for (const lesson of ALL_LESSONS) {
      for (const measure of lesson.measures) {
        expect(measure.slots).toHaveLength(16);
        for (const slot of measure.slots) {
          for (const note of slot) {
            expect(note.string).toBeGreaterThanOrEqual(1);
            expect(note.string).toBeLessThanOrEqual(6);
            if (note.technique === 'slap') {
              expect(note.fret).toBe(-1);
            } else {
              expect(note.fret).toBeGreaterThanOrEqual(0);
              expect(note.fret).toBeLessThanOrEqual(22);
            }
            expect(note.duration16ths).toBeGreaterThanOrEqual(1);
            expect(note.duration16ths).toBeLessThanOrEqual(16);
          }
        }
      }
    }
  });
});
