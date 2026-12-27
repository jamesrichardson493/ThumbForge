export type GuitarString = 1 | 2 | 3 | 4 | 5 | 6; // 1 = high E4, 6 = low E2

export type VoiceType = 'bass' | 'treble';

export type RightHandFinger = 'P' | 'i' | 'm' | 'a';

export type NoteTechnique =
  | 'normal'
  | 'pm'
  | 'hammer'
  | 'pull'
  | 'slide'
  | 'slap'
  | 'harmonic';

export type VoiceMixMode = 'both' | 'bass-only' | 'treble-only';

export type MetronomeSound =
  | 'woodblock'
  | 'rimclick'
  | 'backbeat-2-4'
  | 'thumb-pulse'
  | 'muted';

export type SubdivisionMode = 'quarter' | 'eighth' | 'sixteenth';

export type PillarId =
  | 'boom-chick'
  | 'syncopation'
  | 'travis'
  | 'piedmont'
  | 'polyrhythm'
  | 'walking';

export type AppView = 'library' | 'studio' | 'lab' | 'progress';

export interface TabNote {
  string: GuitarString;
  fret: number; // -1 allowed only when technique === 'slap'
  voice: VoiceType;
  finger: RightHandFinger;
  duration16ths: number; // 1..16
  technique?: NoteTechnique;
  accent?: boolean;
  tieToNext?: boolean;
}

export interface ChordChangeMarker {
  slot: number; // 0..15
  label: string;
}

export interface TabMeasure {
  chord: string;
  chordChanges?: ChordChangeMarker[];
  palmMuteBass?: boolean;
  /** Always 16 slots representing 4/4 sixteenth subdivisions (1 e & a 2 e & a 3 e & a 4 e & a). */
  slots: TabNote[][];
}

export interface ExerciseStage {
  id: string;
  title: string;
  durationSeconds: number;
  startBpm: number;
  targetBpm: number;
  swingAmount?: number; // 0..0.42 (0 = straight, ~0.26 = Piedmont/Delta swing)
  focusCue: string;
  thumbPattern: string;
  measures: TabMeasure[];
}

export interface Routine {
  id: string;
  code: string;
  title: string;
  pillar: PillarId;
  difficulty: 1 | 2 | 3 | 4 | 5;
  keySignature: string;
  tuning: string;
  description: string;
  stages: ExerciseStage[];
}

/**
 * Flattened standalone single-topic lesson derived from parent routine stages.
 * One lesson owns one focused practice screen and can be checked off individually.
 */
export interface ThumbLesson {
  id: string; // stable stage-level ID e.g. 'bc-01-s1'
  lessonNumber: number; // 1..120 sequential curriculum order
  moduleId: string; // parent routine ID e.g. 'bc-01'
  moduleCode: string; // e.g. 'BC-01'
  moduleTitle: string;
  moduleDescription: string;
  partNumber: 1 | 2 | 3 | 4;
  pillar: PillarId;
  difficulty: 1 | 2 | 3 | 4 | 5;
  title: string;
  keySignature: string;
  tuning: string;
  startBpm: number;
  targetBpm: number;
  recommendedDurationSec: number;
  swingAmount?: number;
  focusCue: string;
  thumbPattern: string;
  measures: TabMeasure[];
}

export interface PillarMeta {
  id: PillarId;
  label: string;
  shortLabel: string;
  codePrefix: string;
  description: string;
  accentColor: string;
}

export interface AutoRampConfig {
  enabled: boolean;
  bpmStep: number;
  everyBars: number;
}

export interface PracticeSessionRecord {
  id: string;
  lessonId: string;
  dateIso: string; // YYYY-MM-DD
  timestamp: number;
  durationSec: number;
  maxBpm: number;
  completedFull: boolean; // true when checked off as mastered during session
}

export interface ProgressState {
  personalBests: Record<string, number>; // keyed by lesson.id
  completedLessonIds: string[];          // check-off source of truth
  favoriteLessonIds: string[];
  totalPracticeSec: number;
  sessions: PracticeSessionRecord[];
  streakDays: number;
  lastPracticeDate: string | null;
}
