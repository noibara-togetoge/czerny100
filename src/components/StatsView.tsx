import { useMemo } from 'react';
import { Award, BarChart3, Clock, Flame, Trophy } from 'lucide-react';
import { CHAPTERS, SKILLS } from '../data/metadata';
import { PIECES } from '../data/pieces';
import type { AppData } from '../types';
import {
  addDaysToDateString,
  calculateSkillStats,
  calculateStreaks,
  formatDuration,
  formatLocalDate,
} from '../utils/storage';

interface StatsViewProps {
  data: AppData;
}

export function StatsView({ data }: StatsViewProps) {
  const streaks = useMemo(() => calculateStreaks(data.sessions), [data.sessions]);
  const skillStats = useMemo(
    () => calculateSkillStats(data.progressById),
    [data.progressById],
  );

  const pieceCounts = useMemo(() => {
    let cleared = 0;
    let mastered = 0;
    let active = 0;
    for (const p of PIECES) {
      const st = data.progressById[p.id]?.status ?? 'not_started';
      if (st === 'mastered') {
        mastered += 1;
        cleared += 1;
      } else if (st === 'cleared') {
        cleared += 1;
      } else if (st === 'in_progress' || st === 'tempo_up') {
        active += 1;
      }
    }
    return { cleared, mastered, active };
  }, [data.progressById]);

  // 過去14日間の日別練習時間
  const dailyBars = useMemo(() => {
    const today = formatLocalDate();
    const map: Record<string, number> = {};
    for (const s of data.sessions) {
      map[s.date] = (map[s.date] ?? 0) + s.durationSec;
    }
    const list: { date: string; label: string; minutes: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDaysToDateString(today, -i);
      const mins = Math.round((map[d] ?? 0) / 60);
      list.push({
        date: d,
        label: d.slice(8),
        minutes: mins,
      });
    }
    return list;
  }, [data.sessions]);

  const maxDailyMin = Math.max(15, ...dailyBars.map((b) => b.minutes));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl dark:text-white">
          成長とスキル分析
        </h1>
        <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
          積み上げた練習とピアノ技術の習得バランスを可視化します
        </p>
      </div>

      {/* KPIグリッド */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-[#12151c]">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>制覇曲数</span>
            <Award className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">
            {pieceCounts.cleared}
            <span className="ml-1 text-xs font-normal text-neutral-400">/100</span>
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-[#12151c]">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>殿堂入り</span>
            <Trophy className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">
            {pieceCounts.mastered}
            <span className="ml-1 text-xs font-normal text-neutral-400">曲</span>
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-[#12151c]">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>最高連続</span>
            <Flame className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">
            {streaks.bestStreak}
            <span className="ml-1 text-xs font-normal text-neutral-400">日</span>
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-[#12151c]">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>総練習時間</span>
            <Clock className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-xl font-semibold tabular-nums text-neutral-900 dark:text-white">
            {formatDuration(streaks.totalSeconds)}
          </p>
        </div>
      </div>

      {/* 過去14日間の練習バー */}
      <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-indigo-500" />
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
              過去14日間の練習時間
            </h2>
          </div>
          <span className="text-[11px] text-neutral-400 tabular-nums">単位: 分</span>
        </div>

        <div className="mt-4 grid h-32 grid-cols-14 items-end gap-1 sm:gap-2">
          {dailyBars.map((bar) => {
            const pct = bar.minutes > 0 ? Math.max(10, Math.round((bar.minutes / maxDailyMin) * 100)) : 4;
            return (
              <div key={bar.date} className="flex h-full flex-col items-center justify-end gap-1">
                <div className="flex w-full flex-1 items-end">
                  <div
                    title={`${bar.date}: ${bar.minutes}分`}
                    className={`w-full rounded-t-sm transition-all ${
                      bar.minutes > 0
                        ? 'bg-indigo-500 dark:bg-indigo-400'
                        : 'bg-neutral-100 dark:bg-neutral-800'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-[9px] text-neutral-400 tabular-nums sm:text-[10px]">
                  {bar.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 12技術スキルツリー */}
      <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
          ピアノ技術スキル習得度
        </h2>
        <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
          各技術タグを含む曲を制覇するたびにゲージが伸びます
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SKILLS.map((skill) => {
            const st = skillStats[skill.id] ?? { total: 0, cleared: 0, inProgress: 0 };
            const pct = st.total > 0 ? Math.round((st.cleared / st.total) * 100) : 0;
            return (
              <div key={skill.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">
                    {skill.label}
                  </span>
                  <span className="text-neutral-500 tabular-nums dark:text-neutral-400">
                    {st.cleared} / {st.total}曲 ({pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 章ごとの進捗 */}
      <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
          チャプター別制覇状況
        </h2>
        <div className="mt-3 space-y-2.5">
          {CHAPTERS.map((ch) => {
            const chPieces = PIECES.filter((p) => p.chapter === ch.id);
            const cleared = chPieces.filter((p) => {
              const st = data.progressById[p.id]?.status;
              return st === 'cleared' || st === 'mastered';
            }).length;
            return (
              <div key={ch.id} className="flex items-center gap-3">
                <span className="w-20 shrink-0 text-xs font-medium text-neutral-500 tabular-nums dark:text-neutral-400">
                  {ch.rangeLabel}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${cleared * 10}%` }}
                  />
                </div>
                <span className="w-10 shrink-0 text-right text-xs font-semibold tabular-nums text-neutral-700 dark:text-neutral-300">
                  {cleared}/10
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
