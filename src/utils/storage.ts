import type { PracticeSessionRecord, ProgressState } from '../types/thumb';

export const STORAGE_KEY = 'thumbforge_progress_v1';
export const APP_ID = 'thumbforge';

function computeStreakEndingAt(dateKeys: Set<string>, endDate: string | null): number {
  if (!endDate || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return 0;
  const valid = new Set(Array.from(dateKeys).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)));
  if (!valid.has(endDate)) return 0;
  const [y, m, d] = endDate.split('-').map(Number);
  const cursor = new Date(y, m - 1, d);
  let streak = 0;
  while (valid.has(getTodayIso(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function sessionKey(s: PracticeSessionRecord): string {
  return s.id && s.id.trim() !== '' ? s.id : `${s.lessonId}|${s.timestamp}`;
}

export function mergeProgressStates(
  existing: ProgressState,
  incoming: ProgressState
): ProgressState {
  const completedLessonIds = Array.from(
    new Set([...existing.completedLessonIds, ...incoming.completedLessonIds])
  );
  const favoriteLessonIds = Array.from(
    new Set([...existing.favoriteLessonIds, ...incoming.favoriteLessonIds])
  );

  const personalBests: Record<string, number> = {};
  for (const src of [existing.personalBests, incoming.personalBests]) {
    for (const [key, val] of Object.entries(src)) {
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        personalBests[key] = Math.max(personalBests[key] ?? 0, Math.round(val));
      }
    }
  }

  const sessionMap = new Map<string, PracticeSessionRecord>();
  const existingKeys = new Set<string>();
  for (const s of existing.sessions) {
    const k = sessionKey(s);
    existingKeys.add(k);
    sessionMap.set(k, s);
  }

  let addedSec = 0;
  for (const s of incoming.sessions) {
    const k = sessionKey(s);
    const prev = sessionMap.get(k);
    if (!prev) {
      sessionMap.set(k, s);
      if (!existingKeys.has(k)) {
        addedSec += Math.max(0, Math.floor(s.durationSec));
      }
    } else {
      sessionMap.set(k, {
        ...prev,
        durationSec: Math.max(prev.durationSec, s.durationSec),
        maxBpm: Math.max(prev.maxBpm, s.maxBpm),
        completedFull: prev.completedFull || s.completedFull,
        timestamp: Math.max(prev.timestamp, s.timestamp),
        dateIso: prev.dateIso >= s.dateIso ? prev.dateIso : s.dateIso,
      });
    }
  }

  const sessions = Array.from(sessionMap.values())
    .sort((a, b) => {
      if (b.timestamp !== a.timestamp) return b.timestamp - a.timestamp;
      return b.dateIso.localeCompare(a.dateIso);
    })
    .slice(0, 120);

  const totalPracticeSec = Math.max(
    existing.totalPracticeSec + addedSec,
    incoming.totalPracticeSec
  );

  const dateKeys = new Set<string>();
  if (existing.lastPracticeDate) dateKeys.add(existing.lastPracticeDate);
  if (incoming.lastPracticeDate) dateKeys.add(incoming.lastPracticeDate);
  for (const s of sessionMap.values()) {
    if (s.dateIso) dateKeys.add(s.dateIso);
  }

  const validDates = Array.from(dateKeys)
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
    .sort();
  const lastPracticeDate = validDates.length > 0 ? validDates[validDates.length - 1] : null;
  const computedStreak = computeStreakEndingAt(dateKeys, lastPracticeDate);
  const streakDays = Math.max(existing.streakDays, incoming.streakDays, computedStreak);

  return {
    personalBests,
    completedLessonIds,
    favoriteLessonIds,
    totalPracticeSec,
    sessions,
    streakDays,
    lastPracticeDate,
  };
}

const STAGE_SUFFIXES = ['s1', 's2', 's3', 's4'] as const;

interface LegacyThumbRoutineProgress {
  completedCount?: number;
  bestBpm?: number;
  stageBestBpm?: Record<string, number>;
  lastPracticedAt?: string;
}

interface LegacySessionInput {
  id?: string;
  lessonId?: string;
  routineId?: string;
  dateIso?: string;
  completedAt?: string;
  timestamp?: number;
  durationSec?: number;
  durationSeconds?: number;
  maxBpm?: number;
  peakBpm?: number;
  completedFull?: boolean;
}

interface LegacyProgressInput {
  // Current single-lesson schema
  personalBests?: Record<string, number>;
  completedLessonIds?: string[];
  favoriteLessonIds?: string[];
  totalPracticeSec?: number;
  sessions?: LegacySessionInput[];
  streakDays?: number;
  lastPracticeDate?: string | null;

  // Legacy routine-based fields (FunkPocket handoff + ThumbForge v1)
  completedRoutineIds?: string[];
  favoriteRoutineIds?: string[];
  favorites?: string[];
  routines?: Record<string, LegacyThumbRoutineProgress>;
  recentSessions?: LegacySessionInput[];
  totalMinutes?: number;
  currentStreak?: number;
}

function isStageLessonId(id: string): boolean {
  return /-s[1-4]$/i.test(id);
}

function normalizeLegacyLessonId(id: string): string {
  return isStageLessonId(id) ? id.toLowerCase() : `${id.toLowerCase()}-s1`;
}

function expandParentId(id: string): string[] {
  if (isStageLessonId(id)) return [id.toLowerCase()];
  const base = id.toLowerCase();
  return STAGE_SUFFIXES.map((suffix) => `${base}-${suffix}`);
}

function expandLegacyRoutineIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const out: string[] = [];
  for (const raw of ids) {
    if (typeof raw !== 'string') continue;
    out.push(...expandParentId(raw));
  }
  return Array.from(new Set(out));
}

export function createEmptyProgress(): ProgressState {
  return {
    personalBests: {},
    completedLessonIds: [],
    favoriteLessonIds: [],
    totalPracticeSec: 0,
    sessions: [],
    streakDays: 0,
    lastPracticeDate: null,
  };
}

export function getTodayIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeUpdatedStreak(
  lastPracticeDate: string | null,
  currentStreak: number,
  todayIso: string
): number {
  if (!lastPracticeDate) return 1;
  if (lastPracticeDate === todayIso) return Math.max(1, currentStreak);

  const prev = new Date(`${lastPracticeDate}T00:00:00`);
  const today = new Date(`${todayIso}T00:00:00`);
  const diffDays = Math.round((today.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return Math.max(1, currentStreak) + 1;
  return 1;
}

export function loadProgress(): ProgressState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyProgress();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as LegacyProgressInput;
    return mergeProgress(parsed);
  } catch {
    return createEmptyProgress();
  }
}

export function mergeProgress(parsed: LegacyProgressInput): ProgressState {
  if (!parsed || typeof parsed !== 'object') {
    return createEmptyProgress();
  }

  // Zero-data-loss migration: ONLY expand legacy routine completions when completedLessonIds is absent.
  // If completedLessonIds IS an array (even []), never re-run legacy expansion so unchecking all stays unchecked.
  let completedLessonIds: string[];
  if (Array.isArray(parsed.completedLessonIds)) {
    completedLessonIds = Array.from(
      new Set(parsed.completedLessonIds.filter((id): id is string => typeof id === 'string'))
    );
  } else {
    const expanded = new Set<string>(expandLegacyRoutineIds(parsed.completedRoutineIds));
    if (parsed.routines && typeof parsed.routines === 'object' && !Array.isArray(parsed.routines)) {
      for (const [routineId, rp] of Object.entries(parsed.routines)) {
        if (rp && typeof rp === 'object' && typeof rp.completedCount === 'number' && rp.completedCount > 0) {
          for (const childId of expandParentId(routineId)) {
            expanded.add(childId);
          }
        }
      }
    }
    completedLessonIds = Array.from(expanded);
  }

  // Migrate favorites: prefer favoriteLessonIds, fallback to favoriteRoutineIds or legacy favorites
  let favoriteLessonIds: string[];
  if (Array.isArray(parsed.favoriteLessonIds)) {
    favoriteLessonIds = Array.from(
      new Set(parsed.favoriteLessonIds.filter((id): id is string => typeof id === 'string'))
    );
  } else if (Array.isArray(parsed.favoriteRoutineIds)) {
    favoriteLessonIds = Array.from(
      new Set(
        parsed.favoriteRoutineIds
          .filter((id): id is string => typeof id === 'string')
          .map(normalizeLegacyLessonId)
      )
    );
  } else if (Array.isArray(parsed.favorites)) {
    favoriteLessonIds = Array.from(
      new Set(
        parsed.favorites
          .filter((id): id is string => typeof id === 'string')
          .map(normalizeLegacyLessonId)
      )
    );
  } else {
    favoriteLessonIds = [];
  }

  // Migrate personalBests + any legacy stageBestBpm records from ThumbForge v1
  const personalBests: Record<string, number> = {};
  if (parsed.personalBests && typeof parsed.personalBests === 'object' && !Array.isArray(parsed.personalBests)) {
    for (const [key, val] of Object.entries(parsed.personalBests)) {
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        personalBests[key] = Math.round(val);
      }
    }
  }
  if (parsed.routines && typeof parsed.routines === 'object' && !Array.isArray(parsed.routines)) {
    for (const rp of Object.values(parsed.routines)) {
      if (rp && rp.stageBestBpm && typeof rp.stageBestBpm === 'object') {
        for (const [stageId, bpm] of Object.entries(rp.stageBestBpm)) {
          if (typeof bpm === 'number' && Number.isFinite(bpm) && bpm > 0) {
            const rounded = Math.round(bpm);
            personalBests[stageId] = Math.max(personalBests[stageId] ?? 0, rounded);
          }
        }
      }
    }
  }

  // Migrate sessions (from sessions or legacy recentSessions)
  const rawSessions = Array.isArray(parsed.sessions)
    ? parsed.sessions
    : Array.isArray(parsed.recentSessions)
      ? parsed.recentSessions
      : [];

  const sessions: PracticeSessionRecord[] = rawSessions
    .filter((s): s is LegacySessionInput => Boolean(s && typeof s === 'object'))
    .map((s) => {
      const rawLessonId =
        typeof s.lessonId === 'string'
          ? s.lessonId
          : typeof s.routineId === 'string'
            ? normalizeLegacyLessonId(s.routineId)
            : '';

      const fallbackDate =
        typeof s.completedAt === 'string' && s.completedAt.length >= 10
          ? s.completedAt.slice(0, 10)
          : getTodayIso();
      const parsedTimestamp =
        typeof s.timestamp === 'number' && Number.isFinite(s.timestamp)
          ? s.timestamp
          : typeof s.completedAt === 'string'
            ? Date.parse(s.completedAt) || 0
            : 0;

      const rawDuration =
        typeof s.durationSec === 'number'
          ? s.durationSec
          : typeof s.durationSeconds === 'number'
            ? s.durationSeconds
            : 0;
      const rawBpm =
        typeof s.maxBpm === 'number'
          ? s.maxBpm
          : typeof s.peakBpm === 'number'
            ? s.peakBpm
            : 0;

      const completedFull =
        typeof s.completedFull === 'boolean'
          ? s.completedFull
          : typeof s.completedAt === 'string'; // legacy recentSessions entries were completed logs

      return {
        id: typeof s.id === 'string' ? s.id : `${rawLessonId}-${parsedTimestamp}`,
        lessonId: rawLessonId,
        dateIso: typeof s.dateIso === 'string' ? s.dateIso : fallbackDate,
        timestamp: parsedTimestamp,
        durationSec: Number.isFinite(rawDuration) ? Math.max(0, Math.floor(rawDuration)) : 0,
        maxBpm: Number.isFinite(rawBpm) ? Math.max(0, Math.round(rawBpm)) : 0,
        completedFull,
      };
    })
    .filter((s) => s.lessonId !== '')
    .slice(0, 120);

  const totalPracticeSec =
    typeof parsed.totalPracticeSec === 'number' && Number.isFinite(parsed.totalPracticeSec)
      ? Math.max(0, Math.floor(parsed.totalPracticeSec))
      : typeof parsed.totalMinutes === 'number' && Number.isFinite(parsed.totalMinutes)
        ? Math.max(0, Math.floor(parsed.totalMinutes * 60))
        : 0;

  const streakDays =
    typeof parsed.streakDays === 'number' && Number.isFinite(parsed.streakDays)
      ? Math.max(0, Math.floor(parsed.streakDays))
      : typeof parsed.currentStreak === 'number' && Number.isFinite(parsed.currentStreak)
        ? Math.max(0, Math.floor(parsed.currentStreak))
        : 0;

  return {
    personalBests,
    completedLessonIds,
    favoriteLessonIds,
    totalPracticeSec,
    sessions,
    streakDays,
    lastPracticeDate:
      typeof parsed.lastPracticeDate === 'string' ? parsed.lastPracticeDate : null,
  };
}

export function saveProgress(state: ProgressState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function updateLessonPersonalBest(
  state: ProgressState,
  lessonId: string,
  bpm: number
): ProgressState {
  const rounded = Math.round(bpm);
  const existing = state.personalBests[lessonId] ?? 0;
  if (rounded <= existing) return state;
  return {
    ...state,
    personalBests: {
      ...state.personalBests,
      [lessonId]: rounded,
    },
  };
}

export function toggleFavoriteLesson(state: ProgressState, lessonId: string): ProgressState {
  const exists = state.favoriteLessonIds.includes(lessonId);
  const nextFavorites = exists
    ? state.favoriteLessonIds.filter((id) => id !== lessonId)
    : [...state.favoriteLessonIds, lessonId];
  return {
    ...state,
    favoriteLessonIds: nextFavorites,
  };
}

export function toggleLessonCompleted(
  state: ProgressState,
  lessonId: string,
  now = new Date()
): ProgressState {
  const exists = state.completedLessonIds.includes(lessonId);
  if (exists) {
    return {
      ...state,
      completedLessonIds: state.completedLessonIds.filter((id) => id !== lessonId),
    };
  }
  const todayIso = getTodayIso(now);
  return {
    ...state,
    completedLessonIds: [...state.completedLessonIds, lessonId],
    streakDays: computeUpdatedStreak(state.lastPracticeDate, state.streakDays, todayIso),
    lastPracticeDate: todayIso,
  };
}

export function recordLessonSession(
  state: ProgressState,
  params: {
    lessonId: string;
    durationSec: number;
    maxBpm: number;
    markCompleted: boolean;
    now?: Date;
  }
): ProgressState {
  const now = params.now ?? new Date();
  const todayIso = getTodayIso(now);
  const cleanDuration = Math.max(0, Math.floor(params.durationSec));
  const cleanBpm = Math.round(params.maxBpm);

  const session: PracticeSessionRecord = {
    id: `${params.lessonId}-${now.getTime()}`,
    lessonId: params.lessonId,
    dateIso: todayIso,
    timestamp: now.getTime(),
    durationSec: cleanDuration,
    maxBpm: cleanBpm,
    completedFull: params.markCompleted,
  };

  const nextCompleted =
    params.markCompleted && !state.completedLessonIds.includes(params.lessonId)
      ? [...state.completedLessonIds, params.lessonId]
      : state.completedLessonIds;

  const existingPb = state.personalBests[params.lessonId] ?? 0;
  const nextPersonalBests =
    cleanBpm > existingPb
      ? { ...state.personalBests, [params.lessonId]: cleanBpm }
      : state.personalBests;

  return {
    ...state,
    personalBests: nextPersonalBests,
    completedLessonIds: nextCompleted,
    totalPracticeSec: state.totalPracticeSec + cleanDuration,
    sessions: [session, ...state.sessions].slice(0, 120),
    streakDays: computeUpdatedStreak(state.lastPracticeDate, state.streakDays, todayIso),
    lastPracticeDate: todayIso,
  };
}

export function exportProgressJson(state: ProgressState): string {
  return JSON.stringify({ ...state, appId: APP_ID }, null, 2);
}

export function importProgressJson(jsonText: string): ProgressState {
  const parsed = JSON.parse(jsonText) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid backup JSON');
  }
  if (parsed.bundleType === 'guitar-practice-hub-backup') {
    const apps = parsed.apps;
    if (!apps || typeof apps !== 'object' || Array.isArray(apps)) {
      throw new Error('Invalid Guitar Practice Hub backup file.');
    }
    const slice = (apps as Record<string, unknown>)[APP_ID];
    if (!slice || typeof slice !== 'object' || Array.isArray(slice)) {
      throw new Error('This Hub backup does not contain ThumbForge progress.');
    }
    return mergeProgress(slice as LegacyProgressInput);
  }
  return mergeProgress(parsed as LegacyProgressInput);
}

export function importAndMergeProgressJson(
  existing: ProgressState,
  jsonText: string
): ProgressState {
  return mergeProgressStates(existing, importProgressJson(jsonText));
}
