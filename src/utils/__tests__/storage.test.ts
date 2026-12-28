import { describe, expect, it } from 'vitest';
import {
  createEmptyProgress,
  exportProgressJson,
  importAndMergeProgressJson,
  importProgressJson,
  mergeProgress,
  recordLessonSession,
  toggleFavoriteLesson,
  toggleLessonCompleted,
  updateLessonPersonalBest,
} from '../storage';

describe('ThumbForge single-lesson mastery storage & migration', () => {
  it('starts with clean empty single-lesson defaults', () => {
    const p = createEmptyProgress();
    expect(p.completedLessonIds).toEqual([]);
    expect(p.favoriteLessonIds).toEqual([]);
    expect(p.personalBests).toEqual({});
    expect(p.totalPracticeSec).toBe(0);
    expect(p.streakDays).toBe(0);
    expect(p.sessions).toEqual([]);
    expect(p.lastPracticeDate).toBeNull();
  });

  it('toggles single-lesson mastery check-off and preserves streak on uncheck', () => {
    let p = createEmptyProgress();
    p = toggleLessonCompleted(p, 'bc-01-s1', new Date('2026-12-20T12:00:00Z'));
    expect(p.completedLessonIds).toEqual(['bc-01-s1']);
    expect(p.streakDays).toBe(1);

    // Next day check-off increments streak
    p = toggleLessonCompleted(p, 'bc-01-s2', new Date('2026-12-21T12:00:00Z'));
    expect(p.completedLessonIds).toEqual(['bc-01-s1', 'bc-01-s2']);
    expect(p.streakDays).toBe(2);

    // Unchecking leaves streak intact
    p = toggleLessonCompleted(p, 'bc-01-s1', new Date('2026-12-21T13:00:00Z'));
    expect(p.completedLessonIds).toEqual(['bc-01-s2']);
    expect(p.streakDays).toBe(2);
  });

  it('toggles favorites and keeps personal best BPM strictly monotonic', () => {
    let p = createEmptyProgress();
    p = toggleFavoriteLesson(p, 'tp-01-s1');
    expect(p.favoriteLessonIds).toContain('tp-01-s1');
    p = toggleFavoriteLesson(p, 'tp-01-s1');
    expect(p.favoriteLessonIds).not.toContain('tp-01-s1');

    p = updateLessonPersonalBest(p, 'bc-01-s1', 92);
    expect(p.personalBests['bc-01-s1']).toBe(92);
    p = updateLessonPersonalBest(p, 'bc-01-s1', 84);
    expect(p.personalBests['bc-01-s1']).toBe(92);
    p = updateLessonPersonalBest(p, 'bc-01-s1', 104);
    expect(p.personalBests['bc-01-s1']).toBe(104);
  });

  it('logs practice time and only marks mastered when markCompleted is true', () => {
    let p = createEmptyProgress();
    p = recordLessonSession(p, {
      lessonId: 'bc-01-s1',
      durationSec: 95,
      maxBpm: 88,
      markCompleted: false,
      now: new Date('2026-12-25T12:00:00Z'),
    });
    expect(p.totalPracticeSec).toBe(95);
    expect(p.personalBests['bc-01-s1']).toBe(88);
    expect(p.completedLessonIds).toEqual([]);
    expect(p.sessions[0].completedFull).toBe(false);

    p = recordLessonSession(p, {
      lessonId: 'bc-01-s1',
      durationSec: 45,
      maxBpm: 96,
      markCompleted: true,
      now: new Date('2026-12-25T12:05:00Z'),
    });
    expect(p.totalPracticeSec).toBe(140);
    expect(p.personalBests['bc-01-s1']).toBe(96);
    expect(p.completedLessonIds).toEqual(['bc-01-s1']);
    expect(p.sessions[0].completedFull).toBe(true);
  });

  it('migrates legacy ThumbForge v1 progress (routines, favorites, recentSessions, totalMinutes, currentStreak)', () => {
    const legacy = {
      version: 1,
      totalMinutes: 20,
      currentStreak: 3,
      lastPracticeDate: '2026-12-25',
      favorites: ['bc-02', 'sy-01-s3'],
      routines: {
        'bc-01': {
          completedCount: 2,
          bestBpm: 100,
          stageBestBpm: { 'bc-01-s1': 86, 'bc-01-s4': 100 },
          lastPracticedAt: '2026-12-25T10:00:00Z',
        },
      },
      recentSessions: [
        {
          id: 'bc-01-123',
          routineId: 'bc-01',
          completedAt: '2026-12-25T10:00:00Z',
          durationSeconds: 600,
          peakBpm: 100,
        },
      ],
    };

    const migrated = mergeProgress(legacy);
    expect(migrated.completedLessonIds).toEqual([
      'bc-01-s1',
      'bc-01-s2',
      'bc-01-s3',
      'bc-01-s4',
    ]);
    expect(migrated.favoriteLessonIds).toEqual(['bc-02-s1', 'sy-01-s3']);
    expect(migrated.personalBests['bc-01-s1']).toBe(86);
    expect(migrated.personalBests['bc-01-s4']).toBe(100);
    expect(migrated.totalPracticeSec).toBe(1200);
    expect(migrated.streakDays).toBe(3);
    expect(migrated.sessions).toHaveLength(1);
    expect(migrated.sessions[0].lessonId).toBe('bc-01-s1');
    expect(migrated.sessions[0].durationSec).toBe(600);
    expect(migrated.sessions[0].maxBpm).toBe(100);
    expect(migrated.sessions[0].completedFull).toBe(true);
  });

  it('migrates legacy completedRoutineIds / favoriteRoutineIds and never re-expands when completedLessonIds is []', () => {
    const legacy = {
      completedRoutineIds: ['bc-01'],
      favoriteRoutineIds: ['tp-02'],
      sessions: [{ routineId: 'bc-01', durationSec: 120, maxBpm: 90 }],
    };
    const migrated = mergeProgress(legacy);
    expect(migrated.completedLessonIds).toEqual([
      'bc-01-s1',
      'bc-01-s2',
      'bc-01-s3',
      'bc-01-s4',
    ]);
    expect(migrated.favoriteLessonIds).toEqual(['tp-02-s1']);
    expect(migrated.sessions[0].lessonId).toBe('bc-01-s1');

    // Critical anti-resurrection rule: explicit empty completedLessonIds must stay empty
    const uncheckedAll = mergeProgress({
      completedLessonIds: [],
      completedRoutineIds: ['bc-01'],
      routines: { 'bc-02': { completedCount: 1 } },
    });
    expect(uncheckedAll.completedLessonIds).toEqual([]);
  });

  it('roundtrips progress JSON export and import cleanly', () => {
    let p = createEmptyProgress();
    p = toggleFavoriteLesson(p, 'tp-01-s2');
    p = recordLessonSession(p, {
      lessonId: 'tp-01-s2',
      durationSec: 180,
      maxBpm: 106,
      markCompleted: true,
    });
    const restored = importProgressJson(exportProgressJson(p));
    expect(restored.completedLessonIds).toEqual(['tp-01-s2']);
    expect(restored.favoriteLessonIds).toEqual(['tp-01-s2']);
    expect(restored.personalBests['tp-01-s2']).toBe(106);
    expect(restored.totalPracticeSec).toBe(180);
  });

  it('smart-merges disjoint device backups idempotently and unwraps unified Hub bundles', () => {
    let deviceA = createEmptyProgress();
    deviceA = toggleFavoriteLesson(deviceA, 'bc-01-s1');
    deviceA = recordLessonSession(deviceA, {
      lessonId: 'bc-01-s1',
      durationSec: 180,
      maxBpm: 92,
      markCompleted: true,
      now: new Date('2026-12-26T10:00:00'),
    });

    let deviceB = createEmptyProgress();
    deviceB = toggleFavoriteLesson(deviceB, 'tp-02-s1');
    deviceB = updateLessonPersonalBest(deviceB, 'bc-01-s1', 104);
    deviceB = recordLessonSession(deviceB, {
      lessonId: 'tp-02-s1',
      durationSec: 240,
      maxBpm: 110,
      markCompleted: true,
      now: new Date('2026-12-27T10:00:00'),
    });

    const exportedB = exportProgressJson(deviceB);
    expect(JSON.parse(exportedB).appId).toBe('thumbforge');

    const mergedOnce = importAndMergeProgressJson(deviceA, exportedB);
    expect(mergedOnce.completedLessonIds).toEqual(['bc-01-s1', 'tp-02-s1']);
    expect(mergedOnce.favoriteLessonIds).toEqual(['bc-01-s1', 'tp-02-s1']);
    expect(mergedOnce.personalBests['bc-01-s1']).toBe(104);
    expect(mergedOnce.personalBests['tp-02-s1']).toBe(110);
    expect(mergedOnce.totalPracticeSec).toBe(420);
    expect(mergedOnce.sessions).toHaveLength(2);
    expect(mergedOnce.streakDays).toBe(2);
    expect(mergedOnce.lastPracticeDate).toBe('2026-12-27');

    // Idempotent: importing the same JSON again must NOT double time or sessions
    const mergedTwice = importAndMergeProgressJson(mergedOnce, exportedB);
    expect(mergedTwice.totalPracticeSec).toBe(420);
    expect(mergedTwice.sessions).toHaveLength(2);
    expect(mergedTwice.completedLessonIds).toEqual(['bc-01-s1', 'tp-02-s1']);

    // Unwraps unified Guitar Practice Hub bundle
    const hubBundle = JSON.stringify({
      bundleType: 'guitar-practice-hub-backup',
      version: 1,
      exportedAt: '2026-12-28T12:00:00Z',
      apps: {
        thumbforge: {
          completedLessonIds: ['pb-01-s1'],
          favoriteLessonIds: ['pb-01-s1'],
          personalBests: { 'pb-01-s1': 88 },
          totalPracticeSec: 90,
          sessions: [],
          streakDays: 1,
          lastPracticeDate: '2026-12-28',
        },
      },
    });
    const fromBundle = importAndMergeProgressJson(mergedTwice, hubBundle);
    expect(fromBundle.completedLessonIds).toContain('pb-01-s1');
    expect(fromBundle.completedLessonIds).toContain('bc-01-s1');
    expect(fromBundle.streakDays).toBe(3);
  });
});
