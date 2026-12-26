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

export interface SessionRecord {
  id: string;
  routineId: string;
  routineCode: string;
  routineTitle: string;
  completedAt: string; // ISO string
  durationSeconds: number;
  peakBpm: number;
}

export interface RoutineProgress {
  completedCount: number;
  bestBpm: number;
  stageBestBpm: Record<string, number>;
  lastPracticedAt: string;
}

export interface ThumbForgeProgress {
  version: number;
  totalMinutes: number;
  totalSessions: number;
  currentStreak: number;
  longestStreak: number;
  lastPracticeDate: string | null; // YYYY-MM-DD
  favorites: string[];
  routines: Record<string, RoutineProgress>;
  recentSessions: SessionRecord[];
}
