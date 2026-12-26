import { describe, expect, it } from 'vitest';
import {
  createEmptyProgress,
  exportProgressJson,
  importProgressJson,
  recommendNextRoutine,
  recordSessionCompletion,
  toggleFavoriteRoutine,
} from '../storage';
import { ALL_ROUTINES } from '../../data/routines';

describe('ThumbForge progress storage & recommendation', () => {
  it('starts with clean defaults', () => {
    const p = createEmptyProgress();
    expect(p.totalMinutes).toBe(0);
    expect(p.totalSessions).toBe(0);
    expect(p.currentStreak).toBe(0);
    expect(p.favorites).toEqual([]);
  });

  it('tracks sessions, streaks, and personal best BPMs accurately', () => {
    const r = ALL_ROUTINES[0];
    let p = createEmptyProgress();
    p = recordSessionCompletion(p, r, 90, { [r.stages[0].id]: 84 }, 600, new Date('2026-12-20T12:00:00Z'));
    expect(p.totalSessions).toBe(1);
    expect(p.totalMinutes).toBe(10);
    expect(p.currentStreak).toBe(1);
    expect(p.routines[r.id].bestBpm).toBe(90);

    // Consecutive day bumps streak
    p = recordSessionCompletion(p, r, 102, { [r.stages[0].id]: 88 }, 600, new Date('2026-12-21T12:00:00Z'));
    expect(p.totalSessions).toBe(2);
    expect(p.currentStreak).toBe(2);
    expect(p.longestStreak).toBe(2);
    expect(p.routines[r.id].bestBpm).toBe(102);

    // Gap resets streak to 1
    p = recordSessionCompletion(p, r, 95, {}, 600, new Date('2026-12-25T12:00:00Z'));
    expect(p.currentStreak).toBe(1);
    expect(p.longestStreak).toBe(2);
    expect(p.routines[r.id].bestBpm).toBe(102);
  });

  it('toggles favorites and recommends the next uncompleted routine', () => {
    let p = createEmptyProgress();
    p = toggleFavoriteRoutine(p, 'bc-01');
    expect(p.favorites).toContain('bc-01');
    p = toggleFavoriteRoutine(p, 'bc-01');
    expect(p.favorites).not.toContain('bc-01');

    const firstRec = recommendNextRoutine(ALL_ROUTINES, p);
    expect(firstRec.difficulty).toBe(1);

    p = recordSessionCompletion(p, firstRec, 88, {}, 600);
    const secondRec = recommendNextRoutine(ALL_ROUTINES, p);
    expect(secondRec.id).not.toBe(firstRec.id);
  });

  it('roundtrips progress JSON export and import safely', () => {
    let p = createEmptyProgress();
    p = toggleFavoriteRoutine(p, 'tp-01');
    p = recordSessionCompletion(p, ALL_ROUTINES[10], 104, {}, 600);
    const json = exportProgressJson(p);
    const restored = importProgressJson(json);
    expect(restored.totalSessions).toBe(1);
    expect(restored.favorites).toEqual(['tp-01']);
    expect(restored.routines[ALL_ROUTINES[10].id].bestBpm).toBe(104);
  });
});
