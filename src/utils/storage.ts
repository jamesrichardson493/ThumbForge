import type { Routine, SessionRecord, ThumbForgeProgress } from '../types/thumb';

export const STORAGE_KEY = 'thumbforge_progress_v1';

export function createEmptyProgress(): ThumbForgeProgress {
  return {
    version: 1,
    totalMinutes: 0,
    totalSessions: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastPracticeDate: null,
    favorites: [],
    routines: {},
    recentSessions: [],
  };
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dayDiff(dateKeyA: string, dateKeyB: string): number {
  const [ya, ma, da] = dateKeyA.split('-').map(Number);
  const [yb, mb, db] = dateKeyB.split('-').map(Number);
  const a = Date.UTC(ya, ma - 1, da);
  const b = Date.UTC(yb, mb - 1, db);
  return Math.round((b - a) / 86_400_000);
}

export function loadProgress(): ThumbForgeProgress {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyProgress();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as Partial<ThumbForgeProgress>;
    return validateProgress(parsed);
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(progress: ThumbForgeProgress): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function validateProgress(raw: unknown): ThumbForgeProgress {
  const base = createEmptyProgress();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;

  return {
    version: 1,
    totalMinutes: typeof obj.totalMinutes === 'number' && obj.totalMinutes >= 0 ? obj.totalMinutes : 0,
    totalSessions: typeof obj.totalSessions === 'number' && obj.totalSessions >= 0 ? obj.totalSessions : 0,
    currentStreak: typeof obj.currentStreak === 'number' && obj.currentStreak >= 0 ? obj.currentStreak : 0,
    longestStreak: typeof obj.longestStreak === 'number' && obj.longestStreak >= 0 ? obj.longestStreak : 0,
    lastPracticeDate: typeof obj.lastPracticeDate === 'string' ? obj.lastPracticeDate : null,
    favorites: Array.isArray(obj.favorites)
      ? obj.favorites.filter((x): x is string => typeof x === 'string')
      : [],
    routines:
      obj.routines && typeof obj.routines === 'object' && !Array.isArray(obj.routines)
        ? (obj.routines as ThumbForgeProgress['routines'])
        : {},
    recentSessions: Array.isArray(obj.recentSessions)
      ? (obj.recentSessions as SessionRecord[]).slice(0, 60)
      : [],
  };
}

export function recordSessionCompletion(
  progress: ThumbForgeProgress,
  routine: Routine,
  peakBpm: number,
  stageBestBpmMap: Record<string, number>,
  durationSeconds = 600,
  now = new Date()
): ThumbForgeProgress {
  const today = getTodayKey(now);
  let nextStreak = progress.currentStreak;
  if (progress.lastPracticeDate === null) {
    nextStreak = 1;
  } else {
    const diff = dayDiff(progress.lastPracticeDate, today);
    if (diff === 1) {
      nextStreak = progress.currentStreak + 1;
    } else if (diff > 1) {
      nextStreak = 1;
    }
    // diff === 0 keeps current streak
  }

  const existing = progress.routines[routine.id] ?? {
    completedCount: 0,
    bestBpm: 0,
    stageBestBpm: {},
    lastPracticedAt: now.toISOString(),
  };

  const mergedStageBest: Record<string, number> = { ...existing.stageBestBpm };
  for (const [stageId, bpm] of Object.entries(stageBestBpmMap)) {
    mergedStageBest[stageId] = Math.max(mergedStageBest[stageId] ?? 0, bpm);
  }

  const session: SessionRecord = {
    id: `${routine.id}-${now.getTime()}`,
    routineId: routine.id,
    routineCode: routine.code,
    routineTitle: routine.title,
    completedAt: now.toISOString(),
    durationSeconds,
    peakBpm,
  };

  const addedMinutes = Math.max(1, Math.round(durationSeconds / 60));

  return {
    ...progress,
    totalMinutes: progress.totalMinutes + addedMinutes,
    totalSessions: progress.totalSessions + 1,
    currentStreak: nextStreak,
    longestStreak: Math.max(progress.longestStreak, nextStreak),
    lastPracticeDate: today,
    routines: {
      ...progress.routines,
      [routine.id]: {
        completedCount: existing.completedCount + 1,
        bestBpm: Math.max(existing.bestBpm, peakBpm),
        stageBestBpm: mergedStageBest,
        lastPracticedAt: now.toISOString(),
      },
    },
    recentSessions: [session, ...progress.recentSessions].slice(0, 60),
  };
}

export function toggleFavoriteRoutine(
  progress: ThumbForgeProgress,
  routineId: string
): ThumbForgeProgress {
  const exists = progress.favorites.includes(routineId);
  return {
    ...progress,
    favorites: exists
      ? progress.favorites.filter((id) => id !== routineId)
      : [...progress.favorites, routineId],
  };
}

/**
 * Smart Pareto picker: recommends the lowest-difficulty uncompleted routine
 * (or the least-recently practiced routine when all 30 are completed).
 */
export function recommendNextRoutine(
  routines: Routine[],
  progress: ThumbForgeProgress
): Routine {
  const uncompleted = routines
    .filter((r) => !progress.routines[r.id]?.completedCount)
    .sort((a, b) => a.difficulty - b.difficulty || a.code.localeCompare(b.code));

  if (uncompleted.length > 0) return uncompleted[0];

  const sortedByStalest = [...routines].sort((a, b) => {
    const tA = progress.routines[a.id]?.lastPracticedAt ?? '';
    const tB = progress.routines[b.id]?.lastPracticedAt ?? '';
    return tA.localeCompare(tB);
  });
  return sortedByStalest[0] ?? routines[0];
}

export function exportProgressJson(progress: ThumbForgeProgress): string {
  return JSON.stringify(progress, null, 2);
}

export function importProgressJson(jsonText: string): ThumbForgeProgress {
  const parsed = JSON.parse(jsonText) as unknown;
  return validateProgress(parsed);
}
