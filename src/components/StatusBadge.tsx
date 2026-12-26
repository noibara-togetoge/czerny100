import type { PieceStatus } from '../types';

export const STATUS_META: Record<
  PieceStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    dotClass: string;
    tileClass: string;
  }
> = {
  not_started: {
    label: '未着手',
    shortLabel: '未着手',
    badgeClass:
      'bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800/80 dark:text-neutral-400 dark:border-neutral-700',
    dotClass: 'bg-neutral-300 dark:bg-neutral-600',
    tileClass:
      'bg-neutral-100 text-neutral-500 border-neutral-200/80 hover:border-neutral-400 dark:bg-neutral-900 dark:text-neutral-500 dark:border-neutral-800 dark:hover:border-neutral-600',
  },
  in_progress: {
    label: '練習中',
    shortLabel: '練習中',
    badgeClass:
      'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    dotClass: 'bg-blue-500',
    tileClass:
      'bg-blue-50 text-blue-700 border-blue-200 hover:border-blue-400 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/40',
  },
  tempo_up: {
    label: 'テンポ挑戦',
    shortLabel: 'テンポ',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
    dotClass: 'bg-indigo-500',
    tileClass:
      'bg-indigo-100/90 text-indigo-800 border-indigo-300 hover:border-indigo-500 dark:bg-indigo-500/30 dark:text-indigo-200 dark:border-indigo-400/50',
  },
  cleared: {
    label: '指定テンポ制覇',
    shortLabel: '制覇',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dotClass: 'bg-emerald-500',
    tileClass:
      'bg-emerald-500 text-white border-emerald-600 hover:bg-emerald-600 dark:bg-emerald-500/80 dark:border-emerald-400/60',
  },
  mastered: {
    label: '殿堂入り',
    shortLabel: '殿堂',
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dotClass: 'bg-amber-500',
    tileClass:
      'bg-amber-400 text-neutral-950 border-amber-500 hover:bg-amber-500 dark:bg-amber-400/90 dark:text-neutral-950 dark:border-amber-300',
  },
};

export function StatusBadge({
  status,
  compact = false,
}: {
  status: PieceStatus;
  compact?: boolean;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}
