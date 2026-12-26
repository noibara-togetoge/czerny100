import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Pin, Search, X } from 'lucide-react';
import { CHAPTERS, SKILL_MAP, SKILLS } from '../data/metadata';
import { PIECES } from '../data/pieces';
import type { AppData, PieceProgress, PieceStatus, SkillId } from '../types';
import { getEffectiveTimeSignature, getTargetBpm } from '../utils/storage';
import { StatusBadge } from './StatusBadge';

interface LibraryViewProps {
  data: AppData;
  getProgress: (pieceId: number) => PieceProgress;
  onSelectPiece: (pieceId: number) => void;
  onTogglePin: (pieceId: number) => void;
}

const STATUS_FILTERS: { id: 'all' | PieceStatus; label: string }[] = [
  { id: 'all', label: 'すべて' },
  { id: 'not_started', label: '未着手' },
  { id: 'in_progress', label: '練習中' },
  { id: 'tempo_up', label: 'テンポ挑戦' },
  { id: 'cleared', label: '制覇' },
  { id: 'mastered', label: '殿堂入り' },
];

export function LibraryView({
  data,
  getProgress,
  onSelectPiece,
  onTogglePin,
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PieceStatus>('all');
  const [skillFilter, setSkillFilter] = useState<'all' | SkillId>('all');
  const [collapsedChapters, setCollapsedChapters] = useState<Record<number, boolean>>({});

  const filteredPieces = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PIECES.filter((piece) => {
      const prog = data.progressById[piece.id];
      const st = prog?.status ?? 'not_started';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (skillFilter !== 'all' && !piece.skills.includes(skillFilter)) return false;
      if (q) {
        const hay = `${piece.id} no.${piece.id} ${piece.tempoMarking} ${piece.keySignature} ${piece.timeSignature} ${piece.focusPoint} ${piece.skills.map((s) => SKILL_MAP[s].label).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.progressById, query, skillFilter, statusFilter]);

  const toggleChapter = (chapterId: number) => {
    setCollapsedChapters((prev) => ({ ...prev, [chapterId]: !prev[chapterId] }));
  };

  const hasActiveFilter = query.trim() !== '' || statusFilter !== 'all' || skillFilter !== 'all';

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl dark:text-white">
          全100曲ライブラリ
        </h1>
        <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
          ピン留め（最大3曲）でホームの同時進行スロットに登録できます
        </p>
      </div>

      {/* 検索＆フィルタ */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="曲番・調（C major等）・技術・ポイントで検索..."
            className="w-full rounded-lg border border-neutral-200 bg-white py-2.5 pr-9 pl-9 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-indigo-500 focus:outline-none dark:border-neutral-800 dark:bg-[#12151c] dark:text-neutral-100"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="検索をクリア"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* ステータスフィルタ（横スクロール） */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === f.id
                  ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 dark:border-neutral-800 dark:bg-[#12151c] dark:text-neutral-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* 技術タグフィルタ（横スクロール） */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setSkillFilter('all')}
            className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
              skillFilter === 'all'
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                : 'border-neutral-200 bg-neutral-50 text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400'
            }`}
          >
            全技術
          </button>
          {SKILLS.map((sk) => (
            <button
              key={sk.id}
              type="button"
              onClick={() => setSkillFilter(sk.id === skillFilter ? 'all' : sk.id)}
              className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                skillFilter === sk.id
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                  : 'border-neutral-200 bg-neutral-50 text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400'
              }`}
            >
              {sk.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* 結果件数 */}
      {hasActiveFilter && (
        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
          <span className="tabular-nums">{filteredPieces.length} 曲が見つかりました</span>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStatusFilter('all');
              setSkillFilter('all');
            }}
            className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            フィルタ解除
          </button>
        </div>
      )}

      {/* チャプター別一覧 */}
      <div className="space-y-3">
        {CHAPTERS.map((ch) => {
          const chPieces = filteredPieces.filter((p) => p.chapter === ch.id);
          if (chPieces.length === 0) return null;

          const allChPieces = PIECES.filter((p) => p.chapter === ch.id);
          const clearedInCh = allChPieces.filter((p) => {
            const st = data.progressById[p.id]?.status;
            return st === 'cleared' || st === 'mastered';
          }).length;

          const isCollapsed = !hasActiveFilter && Boolean(collapsedChapters[ch.id]);

          return (
            <section
              key={ch.id}
              className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#12151c]"
            >
              <button
                type="button"
                onClick={() => toggleChapter(ch.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-neutral-50 dark:hover:bg-neutral-900/60"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                        {ch.rangeLabel}
                      </span>
                      <span className="truncate text-sm font-semibold text-neutral-900 dark:text-white">
                        {ch.title}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                      {ch.subtitle}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-600 tabular-nums dark:bg-neutral-800 dark:text-neutral-300">
                  {clearedInCh}/10
                </span>
              </button>

              {!isCollapsed && (
                <div className="divide-y divide-neutral-100 border-t border-neutral-100 dark:divide-neutral-800/80 dark:border-neutral-800">
                  {chPieces.map((piece) => {
                    const prog = getProgress(piece.id);
                    const targetBpm = getTargetBpm(piece, prog);
                    const timeSig = getEffectiveTimeSignature(piece, prog);
                    const pct =
                      prog.bestBpm > 0
                        ? Math.min(100, Math.round((prog.bestBpm / targetBpm) * 100))
                        : 0;

                    return (
                      <div
                        key={piece.id}
                        className="flex items-center gap-2 px-3 py-2.5 transition hover:bg-neutral-50/80 sm:px-4 dark:hover:bg-neutral-900/40"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectPiece(piece.id)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-800 tabular-nums dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
                            {piece.id}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">
                                {piece.tempoMarking}
                              </span>
                              <span className="shrink-0 text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
                                {piece.keySignature}・{timeSig}・♩={targetBpm}
                              </span>
                            </div>
                            <div className="mt-1 flex items-center gap-2">
                              <StatusBadge status={prog.status} compact />
                              <div className="flex min-w-0 gap-1 overflow-hidden">
                                {piece.skills.map((sk) => (
                                  <span
                                    key={sk}
                                    className="truncate rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400"
                                  >
                                    {SKILL_MAP[sk].shortLabel}
                                  </span>
                                ))}
                              </div>
                              {pct > 0 && (
                                <span className="ml-auto shrink-0 text-[10px] text-neutral-400 tabular-nums">
                                  最高 {prog.bestBpm} BPM
                                </span>
                              )}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onTogglePin(piece.id)}
                          aria-label={prog.pinned ? 'ピン留め解除' : 'ピン留め'}
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                            prog.pinned
                              ? 'border-indigo-300 bg-indigo-50 text-indigo-600 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-300'
                              : 'border-transparent text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200'
                          }`}
                        >
                          <Pin className={`h-4 w-4 ${prog.pinned ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}

        {filteredPieces.length === 0 && (
          <div className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
            条件に合う曲が見つかりませんでした。
          </div>
        )}
      </div>
    </div>
  );
}
