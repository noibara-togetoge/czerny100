import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Clock,
  Flame,
  Pin,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { PIECE_MAP, PIECES } from '../data/pieces';
import type { AppData, PieceProgress } from '../types';
import {
  calculateStreaks,
  formatDuration,
  generateTodayMenu,
  getDueReviewPieces,
  getSuggestedPracticeBpm,
  getTargetBpm,
} from '../utils/storage';
import { STATUS_META, StatusBadge } from './StatusBadge';

interface HomeViewProps {
  data: AppData;
  getProgress: (pieceId: number) => PieceProgress;
  onSelectPiece: (pieceId: number) => void;
  onGoLibrary: () => void;
}

export function HomeView({
  data,
  getProgress,
  onSelectPiece,
  onGoLibrary,
}: HomeViewProps) {
  const [menuMode, setMenuMode] = useState<15 | 30>(15);

  const summary = useMemo(() => {
    let clearedCount = 0;
    let masteredCount = 0;
    let inProgressCount = 0;
    for (const piece of PIECES) {
      const st = data.progressById[piece.id]?.status ?? 'not_started';
      if (st === 'mastered') {
        masteredCount += 1;
        clearedCount += 1;
      } else if (st === 'cleared') {
        clearedCount += 1;
      } else if (st === 'in_progress' || st === 'tempo_up') {
        inProgressCount += 1;
      }
    }
    return { clearedCount, masteredCount, inProgressCount };
  }, [data.progressById]);

  const streaks = useMemo(() => calculateStreaks(data.sessions), [data.sessions]);
  const dueReviews = useMemo(() => getDueReviewPieces(data.progressById), [data.progressById]);
  const todayMenu = useMemo(() => generateTodayMenu(data, menuMode), [data, menuMode]);

  const pinnedPieces = useMemo(() => {
    const pinned = Object.values(data.progressById)
      .filter((p) => p.pinned)
      .sort((a, b) => a.pieceId - b.pieceId);
    if (pinned.length > 0) return pinned;
    return [getProgress(1)];
  }, [data.progressById, getProgress]);

  const primaryPieceId = pinnedPieces[0]?.pieceId ?? 1;

  return (
    <div className="space-y-6">
      {/* ヘッダー */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Czerny Op. 139 Studio
          </p>
          <h1 className="mt-0.5 truncate text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl dark:text-white">
            今日の練習ダッシュボード
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onSelectPiece(primaryPieceId)}
          className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 py-2.5 text-xs font-medium text-white shadow-xs transition hover:bg-neutral-800 active:scale-[0.98] sm:w-auto dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>No.{primaryPieceId} を弾く</span>
        </button>
      </div>

      {/* サマリー3カード（モバイルでも見やすい2+1構成） */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="col-span-2 rounded-xl border border-neutral-200 bg-white p-4 sm:col-span-1 dark:border-neutral-800 dark:bg-[#12151c]">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>全100曲の制覇</span>
            <Award className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl font-semibold text-neutral-900 dark:text-white">
              {summary.clearedCount}
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">/ 100 曲</span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${summary.clearedCount}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
            進行中 {summary.inProgressCount} 曲・殿堂入り {summary.masteredCount} 曲
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>連続 / 今週</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1 tabular-nums">
            <span className="text-2xl font-semibold text-neutral-900 dark:text-white">
              {streaks.currentStreak}
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">日連続</span>
          </div>
          <p className="mt-2 text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
            直近7日: {streaks.thisWeekDays} / {data.settings.weeklyGoalDays} 日目標
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>今週の練習</span>
            <Clock className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 tabular-nums">
            <span className="text-2xl font-semibold text-neutral-900 dark:text-white">
              {formatDuration(streaks.thisWeekSeconds)}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
            累計 {formatDuration(streaks.totalSeconds)}
          </p>
        </div>
      </div>

      {/* 復習クエスト（対象がある場合のみ目立つ控えめバナー） */}
      {dueReviews.length > 0 && (
        <section className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>忘却曲線メンテナンス（{dueReviews.length}曲）</span>
            </div>
            <span className="text-[11px] text-amber-700/80 dark:text-amber-300/80">
              合格で殿堂入り
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {dueReviews.slice(0, 4).map((rev) => {
              const piece = PIECE_MAP[rev.pieceId];
              return (
                <button
                  key={rev.pieceId}
                  type="button"
                  onClick={() => onSelectPiece(rev.pieceId)}
                  className="inline-flex items-center gap-2 rounded-lg border border-amber-300/80 bg-white px-3 py-2 text-xs font-medium text-neutral-900 transition hover:bg-amber-100/60 dark:border-amber-500/40 dark:bg-[#12151c] dark:text-neutral-100"
                >
                  <span className="font-semibold tabular-nums">No.{piece.id}</span>
                  <span className="text-neutral-500 tabular-nums dark:text-neutral-400">
                    ♩={getTargetBpm(piece, rev)}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-amber-600" />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 今日の練習メニュー（飽きない工夫） */}
      <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-500" />
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
              今日の練習メニュー
            </h2>
          </div>
          <div className="inline-flex rounded-lg border border-neutral-200 bg-neutral-50 p-0.5 text-xs dark:border-neutral-700 dark:bg-neutral-900">
            {([15, 30] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMenuMode(m)}
                className={`rounded-md px-2.5 py-1 font-medium tabular-nums transition ${
                  menuMode === m
                    ? 'bg-white text-neutral-900 shadow-2xs dark:bg-neutral-800 dark:text-white'
                    : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
                }`}
              >
                {m}分
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800/80">
          {todayMenu.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPiece(item.pieceId)}
              className="group flex w-full items-center gap-3 py-3 text-left transition first:pt-1 last:pb-0"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600 tabular-nums dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {item.badge}
                  </span>
                  <span className="text-[11px] text-neutral-400 tabular-nums">
                    約{item.minutes}分
                  </span>
                </div>
                <p className="mt-0.5 truncate text-sm font-medium text-neutral-900 group-hover:text-indigo-600 dark:text-neutral-100 dark:group-hover:text-indigo-400">
                  {item.title}
                </p>
                <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                  {item.subtitle}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-neutral-400 transition group-hover:translate-x-0.5 group-hover:text-neutral-900 dark:group-hover:text-white" />
            </button>
          ))}
        </div>
      </section>

      {/* 同時進行スロット（ピン留め曲） */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Pin className="h-3.5 w-3.5 text-neutral-500" />
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
              同時進行スロット（最大3曲）
            </h2>
          </div>
          <button
            type="button"
            onClick={onGoLibrary}
            className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            曲を選ぶ
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {pinnedPieces.map((prog) => {
            const piece = PIECE_MAP[prog.pieceId];
            const targetBpm = getTargetBpm(piece, prog);
            const suggestedBpm = getSuggestedPracticeBpm(piece, prog);
            const clearedSteps = prog.tempoLadder.filter((s) => Boolean(s.clearedAt)).length;
            return (
              <button
                key={piece.id}
                type="button"
                onClick={() => onSelectPiece(piece.id)}
                className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-3.5 text-left transition hover:border-neutral-400 active:scale-[0.99] dark:border-neutral-800 dark:bg-[#12151c] dark:hover:border-neutral-600"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-base font-semibold text-neutral-900 tabular-nums dark:text-white">
                      No.{piece.id}
                    </span>
                    <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {piece.tempoMarking}・{piece.keySignature}
                    </p>
                  </div>
                  <StatusBadge status={prog.status} compact />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-neutral-500 dark:text-neutral-400">
                    次: <strong className="text-neutral-900 dark:text-white">{suggestedBpm}</strong> / {targetBpm} BPM
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    階段 {clearedSteps}/5
                  </span>
                </div>
                <div className="mt-1.5 flex gap-1">
                  {prog.tempoLadder.map((s) => (
                    <span
                      key={s.percent}
                      className={`h-1 flex-1 rounded-full ${
                        s.clearedAt
                          ? 'bg-emerald-500'
                          : s.streak > 0
                            ? 'bg-indigo-400'
                            : 'bg-neutral-100 dark:bg-neutral-800'
                      }`}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 100曲制覇ミニマップ（10x10グリッド） */}
      <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
              100曲制覇マップ
            </h2>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              番号をタップしてそのまま練習スタジオへ
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[10px] text-neutral-500 dark:text-neutral-400">
            {(['in_progress', 'tempo_up', 'cleared', 'mastered'] as const).map((st) => (
              <span key={st} className="inline-flex items-center gap-1">
                <span className={`h-2 w-2 rounded-xs ${STATUS_META[st].dotClass}`} />
                {STATUS_META[st].shortLabel}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-10 gap-1 sm:gap-1.5">
          {PIECES.map((piece) => {
            const st = data.progressById[piece.id]?.status ?? 'not_started';
            const meta = STATUS_META[st];
            return (
              <button
                key={piece.id}
                type="button"
                onClick={() => onSelectPiece(piece.id)}
                title={`No.${piece.id} (${meta.label})`}
                className={`flex aspect-square items-center justify-center rounded-md border text-[10px] font-medium tabular-nums transition active:scale-95 sm:text-xs ${meta.tileClass}`}
              >
                {piece.id}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
