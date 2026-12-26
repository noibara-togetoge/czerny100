import { PIECE_MAP, PIECES } from '../data/pieces';
import type {
  AppData,
  AppSettings,
  PieceMaster,
  PieceProgress,
  PieceStatus,
  PracticeSession,
  SkillId,
  TempoStep,
} from '../types';

export const STORAGE_KEY = 'czerny100_studio_v1';
export const CURRENT_SCHEMA_VERSION = 1;
export const LADDER_PERCENTS = [60, 70, 80, 90, 100];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  metronomeSound: 'woodblock',
  metronomeVolume: 0.8,
  requiredStreak: 3,
  weeklyGoalDays: 4,
  countInBars: 1,
  soundEffects: true,
  wakeLockEnabled: true,
};

export function formatLocalDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatLocalDate(dt);
}

export function getTargetBpm(piece: PieceMaster, progress?: PieceProgress): number {
  return progress?.customTargetBpm ?? piece.defaultBpm;
}

export function getEffectiveTimeSignature(piece: PieceMaster, progress?: PieceProgress) {
  return progress?.customTimeSignature ?? piece.timeSignature;
}

export function buildTempoLadder(
  targetBpm: number,
  requiredStreak: number,
  existingLadder?: TempoStep[],
): TempoStep[] {
  return LADDER_PERCENTS.map((percent) => {
    const stepBpm = Math.max(40, Math.round((targetBpm * percent) / 100));
    const prev = existingLadder?.find((s) => s.percent === percent);
    return {
      percent,
      targetBpm: stepBpm,
      streak: prev ? Math.min(prev.streak, requiredStreak) : 0,
      requiredStreak,
      clearedAt: prev?.clearedAt,
    };
  });
}

export function createDefaultProgress(pieceId: number, requiredStreak = 3): PieceProgress {
  const piece = PIECE_MAP[pieceId];
  const targetBpm = piece?.defaultBpm ?? 100;
  return {
    pieceId,
    status: 'not_started',
    pinned: pieceId === 1,
    steps: {
      readingDone: false,
      rightHandDone: false,
      leftHandDone: false,
      slowHandsDone: false,
      finalCleared: false,
    },
    tempoLadder: buildTempoLadder(targetBpm, requiredStreak),
    bestBpm: 0,
    weakPoints: [],
    reviewCount: 0,
  };
}

export function computePieceStatus(progress: PieceProgress): PieceStatus {
  if (progress.masteredAt) return 'mastered';
  if (progress.steps.finalCleared) return 'cleared';

  const anyLadderActivity = progress.tempoLadder.some((t) => t.streak > 0 || Boolean(t.clearedAt));
  if (progress.steps.slowHandsDone || anyLadderActivity) {
    return 'tempo_up';
  }

  const anyBasicStep =
    progress.steps.readingDone ||
    progress.steps.rightHandDone ||
    progress.steps.leftHandDone ||
    progress.weakPoints.length > 0 ||
    progress.bestBpm > 0;

  if (anyBasicStep) return 'in_progress';
  return 'not_started';
}

export function getSuggestedPracticeBpm(piece: PieceMaster, progress: PieceProgress): number {
  const target = getTargetBpm(piece, progress);
  if (!progress.steps.slowHandsDone) {
    return Math.max(40, Math.round(target * 0.6));
  }
  const nextUnfinished = progress.tempoLadder.find((step) => !step.clearedAt);
  if (nextUnfinished) {
    return nextUnfinished.targetBpm;
  }
  return target;
}

export function createInitialAppData(): AppData {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    progressById: {
      1: createDefaultProgress(1, DEFAULT_SETTINGS.requiredStreak),
    },
    sessions: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadAppData(): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return normalizeAppData(parsed);
  } catch {
    return createInitialAppData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    const payload: AppData = {
      ...data,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

export function normalizeAppData(input: Partial<AppData>): AppData {
  const settings: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...(input.settings ?? {}),
  };

  const progressById: Record<number, PieceProgress> = {};
  if (input.progressById && typeof input.progressById === 'object') {
    for (const [key, val] of Object.entries(input.progressById)) {
      const id = Number(key);
      if (!Number.isInteger(id) || id < 1 || id > 100 || !val) continue;
      const piece = PIECE_MAP[id];
      const base = createDefaultProgress(id, settings.requiredStreak);
      const merged: PieceProgress = {
        ...base,
        ...val,
        pieceId: id,
        steps: {
          ...base.steps,
          ...(val.steps ?? {}),
        },
        tempoLadder: buildTempoLadder(
          val.customTargetBpm ?? piece.defaultBpm,
          settings.requiredStreak,
          Array.isArray(val.tempoLadder) ? val.tempoLadder : undefined,
        ),
        weakPoints: Array.isArray(val.weakPoints) ? val.weakPoints : [],
        reviewCount: typeof val.reviewCount === 'number' ? val.reviewCount : 0,
      };
      merged.status = computePieceStatus(merged);
      progressById[id] = merged;
    }
  }

  const sessions: PracticeSession[] = Array.isArray(input.sessions)
    ? input.sessions.filter(
        (s): s is PracticeSession =>
          Boolean(s) &&
          typeof s.id === 'string' &&
          typeof s.pieceId === 'number' &&
          typeof s.date === 'string' &&
          typeof s.durationSec === 'number',
      )
    : [];

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : new Date().toISOString(),
    progressById,
    sessions,
    settings,
  };
}

export function validateImportJson(text: string): {
  valid: boolean;
  data?: AppData;
  error?: string;
  summary?: { activePieces: number; clearedPieces: number; sessionsCount: number };
} {
  try {
    const parsed = JSON.parse(text) as Partial<AppData>;
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'JSONの形式が正しくありません。' };
    }
    if (!parsed.progressById && !parsed.sessions) {
      return { valid: false, error: 'Czerny 100 のバックアップデータが見つかりません。' };
    }
    const normalized = normalizeAppData(parsed);
    const values = Object.values(normalized.progressById);
    const activePieces = values.filter((p) => p.status !== 'not_started').length;
    const clearedPieces = values.filter((p) => p.status === 'cleared' || p.status === 'mastered').length;
    return {
      valid: true,
      data: normalized,
      summary: {
        activePieces,
        clearedPieces,
        sessionsCount: normalized.sessions.length,
      },
    };
  } catch {
    return { valid: false, error: 'JSONの解析に失敗しました。ファイル内容を確認してください。' };
  }
}

export function exportAppDataAsJson(data: AppData): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = formatLocalDate();
  a.href = url;
  a.download = `czerny100-backup-${today}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// 統計・分析ヘルパー
export function calculateStreaks(sessions: PracticeSession[]): {
  currentStreak: number;
  bestStreak: number;
  thisWeekDays: number;
  thisWeekSeconds: number;
  totalSeconds: number;
} {
  const uniqueDates = Array.from(new Set(sessions.map((s) => s.date))).sort();
  const today = formatLocalDate();
  const yesterday = addDaysToDateString(today, -1);

  let currentStreak = 0;
  if (uniqueDates.includes(today) || uniqueDates.includes(yesterday)) {
    let cursor = uniqueDates.includes(today) ? today : yesterday;
    const set = new Set(uniqueDates);
    while (set.has(cursor)) {
      currentStreak += 1;
      cursor = addDaysToDateString(cursor, -1);
    }
  }

  let bestStreak = 0;
  let running = 0;
  for (let i = 0; i < uniqueDates.length; i++) {
    if (i === 0 || uniqueDates[i] === addDaysToDateString(uniqueDates[i - 1], 1)) {
      running += 1;
    } else {
      running = 1;
    }
    bestStreak = Math.max(bestStreak, running);
  }

  // 直近7日間（今日を含む）
  const sevenDaysAgo = addDaysToDateString(today, -6);
  const weekSessions = sessions.filter((s) => s.date >= sevenDaysAgo && s.date <= today);
  const thisWeekDays = new Set(weekSessions.map((s) => s.date)).size;
  const thisWeekSeconds = weekSessions.reduce((sum, s) => sum + s.durationSec, 0);
  const totalSeconds = sessions.reduce((sum, s) => sum + s.durationSec, 0);

  return {
    currentStreak,
    bestStreak,
    thisWeekDays,
    thisWeekSeconds,
    totalSeconds,
  };
}

export function getDueReviewPieces(progressById: Record<number, PieceProgress>): PieceProgress[] {
  const today = formatLocalDate();
  return Object.values(progressById)
    .filter(
      (p) =>
        (p.status === 'cleared' || p.status === 'mastered') &&
        Boolean(p.nextReviewAt) &&
        (p.nextReviewAt as string) <= today,
    )
    .sort((a, b) => (a.nextReviewAt ?? '').localeCompare(b.nextReviewAt ?? ''));
}

export interface DailyMenuItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  pieceId: number;
  minutes: number;
  kind: 'review' | 'weak_point' | 'main' | 'next';
}

export function generateTodayMenu(
  data: AppData,
  mode: 15 | 30,
): DailyMenuItem[] {
  const items: DailyMenuItem[] = [];
  const allProgress = Object.values(data.progressById);

  // 1. 復習クエストがあれば最初にウォームアップとして提案
  const dueReviews = getDueReviewPieces(data.progressById);
  if (dueReviews.length > 0) {
    const rev = dueReviews[0];
    const piece = PIECE_MAP[rev.pieceId];
    items.push({
      id: `review-${rev.pieceId}`,
      badge: '復習クエスト',
      title: `No.${piece.id} を指定テンポで再チェック`,
      subtitle: `目標 ${getTargetBpm(piece, rev)} BPM・合格で殿堂入りへ`,
      pieceId: piece.id,
      minutes: mode === 15 ? 4 : 6,
      kind: 'review',
    });
  } else {
    const cleared = allProgress.filter((p) => p.status === 'cleared' || p.status === 'mastered');
    if (cleared.length > 0) {
      const oldest = [...cleared].sort((a, b) =>
        (a.lastPracticedAt ?? '').localeCompare(b.lastPracticedAt ?? ''),
      )[0];
      const piece = PIECE_MAP[oldest.pieceId];
      items.push({
        id: `warm-${piece.id}`,
        badge: 'ウォームアップ',
        title: `No.${piece.id} で指慣らし`,
        subtitle: `過去クリア曲のメンテナンス（${getTargetBpm(piece, oldest)} BPM）`,
        pieceId: piece.id,
        minutes: mode === 15 ? 3 : 5,
        kind: 'review',
      });
    }
  }

  // 2. ピン留め・進行中のメイン攻略曲
  const activePieces = allProgress
    .filter((p) => p.status === 'tempo_up' || p.status === 'in_progress' || p.pinned)
    .filter((p) => p.status !== 'cleared' && p.status !== 'mastered')
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.pieceId - b.pieceId);

  const primary = activePieces[0];
  if (primary) {
    const piece = PIECE_MAP[primary.pieceId];
    const unresolvedWeak = primary.weakPoints.find((w) => !w.resolved);
    if (unresolvedWeak) {
      items.push({
        id: `weak-${piece.id}`,
        badge: '部分攻略',
        title: `No.${piece.id} の苦手箇所（${unresolvedWeak.bars || 'メモ'}）`,
        subtitle: unresolvedWeak.note,
        pieceId: piece.id,
        minutes: mode === 15 ? 5 : 8,
        kind: 'weak_point',
      });
    }

    const suggestedBpm = getSuggestedPracticeBpm(piece, primary);
    items.push({
      id: `main-${piece.id}`,
      badge: 'メイン攻略',
      title: `No.${piece.id} を ${suggestedBpm} BPM で練習`,
      subtitle: primary.steps.slowHandsDone
        ? 'テンポ階段の次の段を3回連続クリアしよう'
        : 'まずは片手・ゆっくり両手ステップを進めよう',
      pieceId: piece.id,
      minutes: mode === 15 ? 7 : 12,
      kind: 'main',
    });
  } else {
    // 次に未着手の若い番号を提案
    const nextPiece = PIECES.find((p) => {
      const st = data.progressById[p.id]?.status;
      return !st || st === 'not_started';
    });
    if (nextPiece) {
      items.push({
        id: `next-${nextPiece.id}`,
        badge: '新しい曲に挑戦',
        title: `No.${nextPiece.id} の譜読みを始める`,
        subtitle: `${nextPiece.keySignature}・${nextPiece.timeSignature}・${nextPiece.tempoMarking}`,
        pieceId: nextPiece.id,
        minutes: mode === 15 ? 10 : 15,
        kind: 'next',
      });
    }
  }

  // 30分モードかつ2曲目の進行曲・次の曲があれば追加
  if (mode === 30) {
    const secondary = activePieces[1];
    if (secondary) {
      const piece = PIECE_MAP[secondary.pieceId];
      items.push({
        id: `second-${piece.id}`,
        badge: '並行練習',
        title: `No.${piece.id} で気分転換`,
        subtitle: `推奨 ${getSuggestedPracticeBpm(piece, secondary)} BPM・${piece.focusPoint}`,
        pieceId: piece.id,
        minutes: 8,
        kind: 'next',
      });
    } else if (primary) {
      const nextUnstarted = PIECES.find(
        (p) => p.id > primary.pieceId && (!data.progressById[p.id] || data.progressById[p.id].status === 'not_started'),
      );
      if (nextUnstarted) {
        items.push({
          id: `preview-${nextUnstarted.id}`,
          badge: '先取り譜読み',
          title: `No.${nextUnstarted.id} をゆっくり眺める`,
          subtitle: '1曲に詰まった時の息抜きに次の曲を少し譜読み',
          pieceId: nextUnstarted.id,
          minutes: 7,
          kind: 'next',
        });
      }
    }
  }

  return items;
}

export function calculateSkillStats(
  progressById: Record<number, PieceProgress>,
): Record<SkillId, { total: number; cleared: number; inProgress: number }> {
  const stats = {} as Record<SkillId, { total: number; cleared: number; inProgress: number }>;
  for (const piece of PIECES) {
    const status = progressById[piece.id]?.status ?? 'not_started';
    for (const skill of piece.skills) {
      if (!stats[skill]) {
        stats[skill] = { total: 0, cleared: 0, inProgress: 0 };
      }
      stats[skill].total += 1;
      if (status === 'cleared' || status === 'mastered') {
        stats[skill].cleared += 1;
      } else if (status === 'in_progress' || status === 'tempo_up') {
        stats[skill].inProgress += 1;
      }
    }
  }
  return stats;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}秒`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}分`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hours}時間${rem}分` : `${hours}時間`;
}
