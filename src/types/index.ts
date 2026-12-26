export type PieceStatus =
  | 'not_started'
  | 'in_progress'
  | 'tempo_up'
  | 'cleared'
  | 'mastered';

export type BeatUnit = 'quarter' | 'dotted-quarter' | 'eighth' | 'half';

export type TimeSignature = '2/4' | '3/4' | '4/4' | '6/8' | '3/8' | '2/2';

export type SkillId =
  | 'five_finger'
  | 'legato'
  | 'scale'
  | 'arpeggio'
  | 'repeated_notes'
  | 'staccato'
  | 'left_hand'
  | 'rhythm'
  | 'ornament'
  | 'chords'
  | 'cantabile'
  | 'leap';

export interface SkillDefinition {
  id: SkillId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface ChapterDefinition {
  id: number;
  rangeLabel: string;
  title: string;
  subtitle: string;
}

export interface PieceMaster {
  id: number; // 1 ~ 100
  chapter: number; // 1 ~ 10
  tempoMarking: string;
  timeSignature: TimeSignature;
  keySignature: string;
  defaultBpm: number;
  beatUnit: BeatUnit;
  skills: SkillId[];
  focusPoint: string;
}

export interface TempoStep {
  percent: number; // 60, 70, 80, 90, 100
  targetBpm: number;
  streak: number;
  requiredStreak: number;
  clearedAt?: string;
}

export interface WeakPoint {
  id: string;
  bars: string;
  note: string;
  resolved: boolean;
  createdAt: string;
}

export interface PieceSteps {
  readingDone: boolean;
  rightHandDone: boolean;
  leftHandDone: boolean;
  slowHandsDone: boolean;
  finalCleared: boolean;
}

export interface PieceProgress {
  pieceId: number;
  status: PieceStatus;
  customTargetBpm?: number;
  customTimeSignature?: TimeSignature;
  pinned: boolean;
  steps: PieceSteps;
  tempoLadder: TempoStep[];
  bestBpm: number;
  weakPoints: WeakPoint[];
  lastPracticedAt?: string;
  clearedAt?: string;
  masteredAt?: string;
  nextReviewAt?: string;
  reviewCount: number;
}

export interface PracticeSession {
  id: string;
  pieceId: number;
  date: string; // YYYY-MM-DD
  timestamp: string; // ISO
  durationSec: number;
  achievedBpm: number;
  note?: string;
}

export type ThemeMode = 'system' | 'light' | 'dark';
export type MetronomeSound = 'woodblock' | 'click' | 'soft';
export type Subdivision = 1 | 2 | 3 | 4;

export interface AppSettings {
  theme: ThemeMode;
  metronomeSound: MetronomeSound;
  metronomeVolume: number; // 0 ~ 1
  requiredStreak: number; // デフォルト 3
  weeklyGoalDays: number; // デフォルト 4
  countInBars: 0 | 1;
  soundEffects: boolean;
  wakeLockEnabled: boolean;
}

export interface AppData {
  schemaVersion: number;
  updatedAt: string;
  progressById: Record<number, PieceProgress>;
  sessions: PracticeSession[];
  settings: AppSettings;
}

export type NavTab = 'home' | 'library' | 'practice' | 'stats' | 'settings';
