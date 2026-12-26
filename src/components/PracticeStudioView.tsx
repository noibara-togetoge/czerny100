import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Clock,
  Focus,
  Gauge,
  Hand,
  Lightbulb,
  Minus,
  Pause,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { SKILL_MAP } from '../data/metadata';
import { PIECE_MAP } from '../data/pieces';
import { useWakeLock } from '../hooks/useWakeLock';
import type {
  AppSettings,
  PieceProgress,
  PieceSteps,
  PracticeSession,
  Subdivision,
  TimeSignature,
} from '../types';
import {
  getBeatsPerBar,
  MetronomeEngine,
  type MetronomeTickEvent,
} from '../utils/metronomeEngine';
import {
  formatDuration,
  formatLocalDate,
  getEffectiveTimeSignature,
  getSuggestedPracticeBpm,
  getTargetBpm,
} from '../utils/storage';
import { StatusBadge } from './StatusBadge';

interface PracticeStudioViewProps {
  pieceId: number;
  progress: PieceProgress;
  sessions: PracticeSession[];
  settings: AppSettings;
  onSelectPiece: (pieceId: number) => void;
  onTogglePin: (pieceId: number) => void;
  onToggleBasicStep: (pieceId: number, stepKey: keyof PieceSteps) => void;
  onIncrementTempoStreak: (
    pieceId: number,
    percent: number,
  ) => { stepJustCleared: boolean; pieceJustCleared: boolean };
  onResetTempoStreak: (pieceId: number, percent: number) => void;
  onToggleTempoStepComplete: (pieceId: number, percent: number) => void;
  onCompleteReviewQuest: (pieceId: number) => void;
  onUpdatePieceCustomSpec: (
    pieceId: number,
    customTargetBpm?: number,
    customTimeSignature?: TimeSignature,
  ) => void;
  onAddWeakPoint: (pieceId: number, bars: string, note: string) => void;
  onToggleWeakPoint: (pieceId: number, weakPointId: string) => void;
  onDeleteWeakPoint: (pieceId: number, weakPointId: string) => void;
  onRecordSession: (
    pieceId: number,
    durationSec: number,
    achievedBpm: number,
    note?: string,
  ) => void;
  onNotify: (message: string) => void;
}

const TIME_SIGNATURES: TimeSignature[] = ['2/4', '3/4', '4/4', '6/8', '3/8', '2/2'];

const SUBDIVISION_OPTIONS: { value: Subdivision; label: string }[] = [
  { value: 1, label: '1拍' },
  { value: 2, label: '8分' },
  { value: 3, label: '3連' },
  { value: 4, label: '16分' },
];

export function PracticeStudioView({
  pieceId,
  progress,
  sessions,
  settings,
  onSelectPiece,
  onTogglePin,
  onToggleBasicStep,
  onIncrementTempoStreak,
  onResetTempoStreak,
  onToggleTempoStepComplete,
  onCompleteReviewQuest,
  onUpdatePieceCustomSpec,
  onAddWeakPoint,
  onToggleWeakPoint,
  onDeleteWeakPoint,
  onRecordSession,
  onNotify,
}: PracticeStudioViewProps) {
  const piece = PIECE_MAP[pieceId];
  const targetBpm = getTargetBpm(piece, progress);
  const timeSignature = getEffectiveTimeSignature(piece, progress);
  const beatsPerBar = getBeatsPerBar(timeSignature);

  // スリープ防止（練習画面アクティブ時）
  const wakeLockActive = useWakeLock(settings.wakeLockEnabled);

  // UI状態
  const [focusMode, setFocusMode] = useState(false);
  const [showSpecEditor, setShowSpecEditor] = useState(false);
  const [editBpm, setEditBpm] = useState(targetBpm);
  const [editTimeSig, setEditTimeSig] = useState<TimeSignature>(timeSignature);
  const [activeSubTab, setActiveSubTab] = useState<'steps' | 'weak' | 'history'>('steps');

  // メトロノーム状態
  const [bpm, setBpm] = useState(() => getSuggestedPracticeBpm(piece, progress));
  const [isPlaying, setIsPlaying] = useState(false);
  const [subdivision, setSubdivision] = useState<Subdivision>(1);
  const [countInBars, setCountInBars] = useState<0 | 1>(settings.countInBars);
  const [showMetroOptions, setShowMetroOptions] = useState(false);
  const [autoStepEnabled, setAutoStepEnabled] = useState(false);
  const [autoStepBars, setAutoStepBars] = useState(8);
  const [autoStepIncrement, setAutoStepIncrement] = useState(2);
  const [tick, setTick] = useState<MetronomeTickEvent | null>(null);
  const [selectedLadderPercent, setSelectedLadderPercent] = useState<number>(() => {
    const next = progress.tempoLadder.find((s) => !s.clearedAt);
    return next ? next.percent : 100;
  });

  // タイマー状態（練習計測）
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [sessionMaxBpm, setSessionMaxBpm] = useState(bpm);

  // 苦手メモフォーム
  const [weakBars, setWeakBars] = useState('');
  const [weakNote, setWeakNote] = useState('');

  // タップテンポ用
  const tapTimesRef = useRef<number[]>([]);

  // MetronomeEngineインスタンス
  const engineRef = useRef<MetronomeEngine | null>(null);

  if (!engineRef.current) {
    engineRef.current = new MetronomeEngine({
      bpm,
      timeSignature,
      subdivision,
      sound: settings.metronomeSound,
      volume: settings.metronomeVolume,
      countInBars,
      autoStepEnabled,
      autoStepBars,
      autoStepIncrement,
      autoStepMaxBpm: targetBpm,
    });
  }

  // 曲切替時にメトロノーム・BPM・仕様を同期
  useEffect(() => {
    engineRef.current?.stop();
    setIsPlaying(false);
    setTick(null);
    const suggested = getSuggestedPracticeBpm(piece, progress);
    setBpm(suggested);
    setSessionMaxBpm(suggested);
    setEditBpm(getTargetBpm(piece, progress));
    setEditTimeSig(getEffectiveTimeSignature(piece, progress));
    setShowSpecEditor(false);
    const nextUnfinished = progress.tempoLadder.find((s) => !s.clearedAt);
    setSelectedLadderPercent(nextUnfinished ? nextUnfinished.percent : 100);
    // 曲切替でタイマーが溜まっていたら自動記録
    setTimerRunning(false);
    setElapsedSec(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pieceId]);

  // メトロノーム設定同期
  useEffect(() => {
    engineRef.current?.updateOptions({
      bpm,
      timeSignature,
      subdivision,
      sound: settings.metronomeSound,
      volume: settings.metronomeVolume,
      countInBars,
      autoStepEnabled,
      autoStepBars,
      autoStepIncrement,
      autoStepMaxBpm: targetBpm,
      onTick: (ev) => setTick(ev),
      onBpmAutoChange: (nextBpm) => {
        setBpm(nextBpm);
        setSessionMaxBpm((prev) => Math.max(prev, nextBpm));
        onNotify(`オートステップアップ：${nextBpm} BPM`);
      },
    });
  }, [
    bpm,
    timeSignature,
    subdivision,
    settings.metronomeSound,
    settings.metronomeVolume,
    countInBars,
    autoStepEnabled,
    autoStepBars,
    autoStepIncrement,
    targetBpm,
    onNotify,
  ]);

  // アンマウント時に停止
  useEffect(() => {
    return () => {
      engineRef.current?.stop();
    };
  }, []);

  // 練習タイマーのカウント
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const changeBpm = useCallback((next: number) => {
    const clamped = Math.max(30, Math.min(240, Math.round(next)));
    setBpm(clamped);
    setSessionMaxBpm((prev) => Math.max(prev, clamped));
  }, []);

  const togglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.getRunning()) {
      engine.stop();
      setIsPlaying(false);
      setTick(null);
    } else {
      engine.start();
      setIsPlaying(true);
      setTimerRunning(true);
    }
  }, []);

  // キーボードショートカット（PC利用時の快適性）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        changeBpm(bpm + (e.shiftKey ? 5 : 1));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        changeBpm(bpm - (e.shiftKey ? 5 : 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bpm, changeBpm, togglePlay]);

  const handleTapTempo = () => {
    const now = performance.now();
    const list = tapTimesRef.current;
    if (list.length > 0 && now - list[list.length - 1] > 2000) {
      tapTimesRef.current = [now];
      return;
    }
    list.push(now);
    if (list.length > 5) list.shift();
    if (list.length >= 2) {
      let sum = 0;
      for (let i = 1; i < list.length; i++) {
        sum += list[i] - list[i - 1];
      }
      const avgMs = sum / (list.length - 1);
      const calculated = Math.round(60000 / avgMs);
      changeBpm(calculated);
    }
  };

  const handleSaveSession = () => {
    const sec = Math.max(elapsedSec, 60);
    onRecordSession(pieceId, sec, Math.max(sessionMaxBpm, bpm));
    setTimerRunning(false);
    setElapsedSec(0);
    engineRef.current?.playStepTick(settings.soundEffects);
    onNotify(`No.${pieceId} の練習（${formatDuration(sec)}）を記録しました`);
  };

  const handleChallengeSuccess = (percent: number, stepBpm: number) => {
    setBpm(stepBpm);
    setSessionMaxBpm((prev) => Math.max(prev, stepBpm));
    const res = onIncrementTempoStreak(pieceId, percent);
    if (res.pieceJustCleared) {
      engineRef.current?.playSuccessChime(settings.soundEffects);
      onNotify(`🎉 No.${pieceId} を指定テンポで制覇しました！`);
    } else if (res.stepJustCleared) {
      engineRef.current?.playSuccessChime(settings.soundEffects);
      const nextStep = progress.tempoLadder.find((s) => s.percent > percent);
      if (nextStep) {
        setSelectedLadderPercent(nextStep.percent);
        setBpm(nextStep.targetBpm);
        onNotify(`突破！次は ${nextStep.percent}%（${nextStep.targetBpm} BPM）に挑戦`);
      } else {
        onNotify(`${percent}%（${stepBpm} BPM）をクリア！`);
      }
    } else {
      engineRef.current?.playStepTick(settings.soundEffects);
    }
  };

  const handleApplySpec = () => {
    const clamped = Math.max(30, Math.min(240, editBpm));
    onUpdatePieceCustomSpec(pieceId, clamped, editTimeSig);
    setShowSpecEditor(false);
    onNotify(`目標を ${clamped} BPM / ${editTimeSig} に更新しました`);
  };

  const handleAddWeakSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!weakNote.trim()) return;
    onAddWeakPoint(pieceId, weakBars, weakNote);
    setWeakBars('');
    setWeakNote('');
    onNotify('苦手小節メモを追加しました');
  };

  const today = formatLocalDate();
  const isDueForReview =
    (progress.status === 'cleared' || progress.status === 'mastered') &&
    Boolean(progress.nextReviewAt) &&
    (progress.nextReviewAt as string) <= today;

  const pieceSessions = useMemo(
    () => sessions.filter((s) => s.pieceId === pieceId),
    [sessions, pieceId],
  );

  const activeLadderStep =
    progress.tempoLadder.find((s) => s.percent === selectedLadderPercent) ??
    progress.tempoLadder[0];

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  // BPM推移グラフ用のデータ（古い順・最大12件）
  const chartPoints = useMemo(() => {
    const recent = [...pieceSessions].slice(0, 12).reverse();
    return recent;
  }, [pieceSessions]);

  return (
    <div className="space-y-4">
      {/* ヘッダー（曲ナビ＋アクション） */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            disabled={pieceId <= 1}
            onClick={() => onSelectPiece(pieceId - 1)}
            aria-label="前の曲"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-35 dark:border-neutral-800 dark:bg-[#12151c] dark:text-neutral-300"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0 px-1">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight text-neutral-900 tabular-nums sm:text-xl dark:text-white">
                No.{piece.id}
              </h1>
              <StatusBadge status={progress.status} compact />
            </div>
            <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
              {piece.tempoMarking}・{piece.keySignature}・{timeSignature}
            </p>
          </div>
          <button
            type="button"
            disabled={pieceId >= 100}
            onClick={() => onSelectPiece(pieceId + 1)}
            aria-label="次の曲"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-35 dark:border-neutral-800 dark:bg-[#12151c] dark:text-neutral-300"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowSpecEditor((v) => !v)}
            className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition ${
              showSpecEditor
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-[#12151c] dark:text-neutral-300'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="tabular-nums">目標 {targetBpm}</span>
          </button>

          <button
            type="button"
            onClick={() => onTogglePin(pieceId)}
            aria-label={progress.pinned ? 'ピン留め解除' : 'ピン留め'}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
              progress.pinned
                ? 'border-indigo-300 bg-indigo-50 text-indigo-600 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-300'
                : 'border-neutral-200 bg-white text-neutral-500 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-[#12151c] dark:text-neutral-400'
            }`}
          >
            <Pin className={`h-4 w-4 ${progress.pinned ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setFocusMode((v) => !v)}
            aria-label="フォーカスモード"
            title="メトロノーム集中表示"
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
              focusMode
                ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                : 'border-neutral-200 bg-white text-neutral-500 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-[#12151c] dark:text-neutral-400'
            }`}
          >
            <Focus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 手元の楽譜に合わせた目標BPM・拍子編集パネル */}
      {showSpecEditor && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 dark:border-indigo-500/30 dark:bg-indigo-500/10">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-neutral-900 dark:text-white">
              お手元の楽譜に合わせて目標をカスタマイズ
            </p>
            <button
              type="button"
              onClick={() => {
                setEditBpm(piece.defaultBpm);
                setEditTimeSig(piece.timeSignature);
              }}
              className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              初期値に戻す
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-neutral-600 dark:text-neutral-300">
                指定テンポ（BPM）
              </label>
              <input
                type="number"
                min={30}
                max={240}
                value={editBpm}
                onChange={(e) => setEditBpm(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium tabular-nums dark:border-neutral-700 dark:bg-[#12151c] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-600 dark:text-neutral-300">
                拍子
              </label>
              <select
                value={editTimeSig}
                onChange={(e) => setEditTimeSig(e.target.value as TimeSignature)}
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium tabular-nums dark:border-neutral-700 dark:bg-[#12151c] dark:text-white"
              >
                {TIME_SIGNATURES.map((ts) => (
                  <option key={ts} value={ts}>
                    {ts}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowSpecEditor(false)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
            >
              キャンセル
            </button>
            <button
              type="button"
              onClick={handleApplySpec}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
            >
              反映する
            </button>
          </div>
        </div>
      )}

      {/* メイン2カラム（スマホは1カラム縦積み、PCは左メトロノーム・右攻略） */}
      <div className={`grid gap-4 ${focusMode ? 'grid-cols-1 max-w-xl mx-auto' : 'grid-cols-1 lg:grid-cols-12'}`}>
        {/* 左カラム：高精度スマートメトロノーム */}
        <div className={focusMode ? 'space-y-4' : 'space-y-4 lg:col-span-5'}>
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-neutral-800 dark:bg-[#12151c]">
            {/* 上段ステータス（拍子・スリープ防止状態） */}
            <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <div className="flex items-center gap-2">
                <Gauge className="h-3.5 w-3.5 text-indigo-500" />
                <span className="font-medium tabular-nums">{timeSignature} 拍子</span>
                {tick?.isCountIn && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                    カウントイン
                  </span>
                )}
                {isPlaying && tick && !tick.isCountIn && (
                  <span className="text-[11px] tabular-nums text-neutral-400">
                    {tick.barNumber}小節目
                  </span>
                )}
              </div>
              {wakeLockActive && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  常時点灯
                </span>
              )}
            </div>

            {/* 拍インジケーター */}
            <div className="mt-4 flex items-center justify-center gap-3">
              {Array.from({ length: beatsPerBar }).map((_, idx) => {
                const isActive = isPlaying && tick?.beatIndex === idx && tick.subIndex === 0;
                const isAccent = idx === 0;
                return (
                  <div
                    key={idx}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border text-xs font-semibold tabular-nums transition-all duration-75 ${
                      isActive
                        ? isAccent
                          ? 'animate-beat border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-500/40'
                          : 'animate-beat border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                        : isAccent
                          ? 'border-indigo-200 bg-indigo-50/70 text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-500'
                    }`}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>

            {/* 巨大BPM表示 */}
            <div className="mt-4 text-center">
              <div className="inline-flex items-baseline gap-1.5 tabular-nums">
                <span className="text-5xl font-bold tracking-tight text-neutral-900 sm:text-6xl dark:text-white">
                  {bpm}
                </span>
                <span className="text-sm font-medium text-neutral-400">BPM</span>
              </div>
              <p className="mt-1 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                指定テンポ（{targetBpm} BPM）の{' '}
                <strong className="text-neutral-800 dark:text-neutral-200">
                  {Math.round((bpm / targetBpm) * 100)}%
                </strong>
              </p>
            </div>

            {/* BPM調整ボタン（スマホ360pxでもはみ出さない均等4グリッド） */}
            <div className="mt-4 grid grid-cols-4 gap-2">
              {[-5, -1, 1, 5].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => changeBpm(bpm + delta)}
                  className="flex h-11 items-center justify-center gap-0.5 rounded-xl border border-neutral-200 bg-neutral-50 text-sm font-semibold text-neutral-800 tabular-nums transition hover:bg-neutral-100 active:scale-95 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
                >
                  {delta < 0 ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  {Math.abs(delta)}
                </button>
              ))}
            </div>

            {/* スライダー */}
            <div className="mt-3">
              <input
                type="range"
                min={30}
                max={200}
                value={Math.min(200, bpm)}
                onChange={(e) => changeBpm(Number(e.target.value))}
                aria-label="テンポスライダー"
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-neutral-200 accent-indigo-600 dark:bg-neutral-800"
              />
            </div>

            {/* クイックパーセントプリセット */}
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {[60, 70, 80, 90, 100].map((pct) => {
                const val = Math.max(40, Math.round((targetBpm * pct) / 100));
                const isSelected = bpm === val;
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => {
                      changeBpm(val);
                      setSelectedLadderPercent(pct);
                    }}
                    className={`rounded-lg border py-1.5 text-center transition ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-400'
                    }`}
                  >
                    <div className="text-[10px] font-medium tabular-nums">{pct}%</div>
                    <div className="text-xs font-semibold tabular-nums">{val}</div>
                  </button>
                );
              })}
            </div>

            {/* 特大再生/停止 + タップテンポ */}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className={`flex h-13 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-semibold shadow-xs transition active:scale-[0.98] ${
                  isPlaying
                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                    : 'bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-5 w-5 fill-current" />
                    <span>停止</span>
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5 fill-current" />
                    <span>メトロノーム開始</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleTapTempo}
                className="flex h-13 shrink-0 flex-col items-center justify-center rounded-xl border border-neutral-200 bg-white px-3.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50 active:scale-95 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
              >
                <Hand className="h-4 w-4" />
                <span className="mt-0.5 text-[10px]">タップ</span>
              </button>
            </div>

            {/* 練習タイマー＆記録バー */}
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-neutral-100 bg-neutral-50 px-3 py-2 dark:border-neutral-800/80 dark:bg-neutral-900/60">
              <div className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300">
                <Clock className={`h-3.5 w-3.5 ${timerRunning ? 'text-emerald-500' : 'text-neutral-400'}`} />
                <span className="font-mono text-sm font-semibold tabular-nums text-neutral-900 dark:text-white">
                  {formatTimer(elapsedSec)}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((v) => !v)}
                  className="rounded px-1.5 py-0.5 text-[11px] font-medium text-neutral-500 hover:bg-neutral-200/70 dark:hover:bg-neutral-800"
                >
                  {timerRunning ? '一時停止' : '計測'}
                </button>
              </div>
              <button
                type="button"
                onClick={handleSaveSession}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 active:scale-95"
              >
                <Save className="h-3.5 w-3.5" />
                <span>練習を記録</span>
              </button>
            </div>

            {/* 詳細メトロノーム設定（折りたたみ） */}
            <div className="mt-3 border-t border-neutral-100 pt-2.5 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setShowMetroOptions((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-medium text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
              >
                <span>細分化・カウントイン・オートステップアップ</span>
                {showMetroOptions ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>

              {showMetroOptions && (
                <div className="mt-3 space-y-3">
                  {/* 細分化 */}
                  <div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      ビートの細分化（サブディビジョン）
                    </p>
                    <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                      {SUBDIVISION_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setSubdivision(opt.value)}
                          className={`rounded-lg border py-1.5 text-xs font-medium transition ${
                            subdivision === opt.value
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                              : 'border-neutral-200 bg-white text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* カウントイン */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-neutral-600 dark:text-neutral-300">
                      開始前の予備拍（1小節）
                    </span>
                    <button
                      type="button"
                      onClick={() => setCountInBars((v) => (v === 1 ? 0 : 1))}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        countInBars === 1
                          ? 'bg-indigo-600 text-white'
                          : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                      }`}
                    >
                      {countInBars === 1 ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  {/* オートステップアップ */}
                  <div className="rounded-xl border border-neutral-200/80 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/50">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
                          オート・ステップアップ
                        </p>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          一定小節ごとに自動でテンポUP（上限 {targetBpm} BPM）
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAutoStepEnabled((v) => !v)}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
                          autoStepEnabled
                            ? 'bg-indigo-600 text-white'
                            : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                        }`}
                      >
                        {autoStepEnabled ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    {autoStepEnabled && (
                      <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                        <label className="block">
                          <span className="text-[11px] text-neutral-500">何小節ごと</span>
                          <select
                            value={autoStepBars}
                            onChange={(e) => setAutoStepBars(Number(e.target.value))}
                            className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 tabular-nums dark:border-neutral-700 dark:bg-[#12151c]"
                          >
                            {[4, 8, 16, 24, 32].map((b) => (
                              <option key={b} value={b}>
                                {b} 小節ごと
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          <span className="text-[11px] text-neutral-500">上昇幅</span>
                          <select
                            value={autoStepIncrement}
                            onChange={(e) => setAutoStepIncrement(Number(e.target.value))}
                            className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 tabular-nums dark:border-neutral-700 dark:bg-[#12151c]"
                          >
                            {[1, 2, 3, 4, 5].map((inc) => (
                              <option key={inc} value={inc}>
                                +{inc} BPM
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* 右カラム：攻略ステップ・テンポ階段・苦手メモ・履歴 */}
        {!focusMode && (
          <div className="space-y-4 lg:col-span-7">
            {/* 曲のワンポイントアドバイス */}
            <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-[#12151c]">
              <div className="flex items-start gap-2.5">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-neutral-900 dark:text-neutral-100">
                    {piece.focusPoint}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {piece.skills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
                      >
                        {SKILL_MAP[sk].label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 復習クエストバナー */}
            {isDueForReview && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/80 bg-amber-50/80 p-3.5 dark:border-amber-500/40 dark:bg-amber-500/10">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                    復習クエスト到達！指定テンポ（{targetBpm} BPM）で通せますか？
                  </p>
                  <p className="mt-0.5 text-[11px] text-amber-800/80 dark:text-amber-300/80">
                    合格すると「殿堂入り」になり次のメンテナンスまで記憶が定着します
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onCompleteReviewQuest(pieceId);
                    engineRef.current?.playSuccessChime(settings.soundEffects);
                    onNotify(`🏆 No.${pieceId} 復習合格・殿堂入りしました！`);
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-amber-400"
                >
                  <Award className="h-4 w-4" />
                  <span>復習クリア</span>
                </button>
              </div>
            )}

            {/* サブタブ（攻略 / 苦手メモ / 履歴） */}
            <div className="grid grid-cols-3 rounded-xl border border-neutral-200 bg-neutral-100/80 p-1 text-xs font-medium dark:border-neutral-800 dark:bg-neutral-900">
              {(
                [
                  { id: 'steps', label: '攻略ステップ' },
                  {
                    id: 'weak',
                    label: `苦手メモ (${progress.weakPoints.filter((w) => !w.resolved).length})`,
                  },
                  { id: 'history', label: `履歴 (${pieceSessions.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSubTab(tab.id)}
                  className={`rounded-lg py-2 text-center transition ${
                    activeSubTab === tab.id
                      ? 'bg-white text-neutral-900 shadow-2xs dark:bg-[#12151c] dark:text-white'
                      : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* タブ1：攻略ステップ＆テンポ階段 */}
            {activeSubTab === 'steps' && (
              <div className="space-y-4">
                {/* Step 1 - 3: 基礎ステップ */}
                <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Step 1 – 3：土台づくり
                  </h2>
                  <div className="mt-2.5 space-y-2">
                    {(
                      [
                        {
                          key: 'readingDone',
                          step: 'Step 1',
                          title: '曲を知る・譜読み完了',
                          desc: '調性・拍子・運指・反復記号を確認して全体像をつかむ',
                          bpmHint: undefined,
                        },
                        {
                          key: 'rightHandDone',
                          step: 'Step 2a',
                          title: '右手だけゆっくりマスター',
                          desc: `目安 ${Math.max(40, Math.round(targetBpm * 0.6))} BPM で運指どおりミスなく弾く`,
                          bpmHint: Math.max(40, Math.round(targetBpm * 0.6)),
                        },
                        {
                          key: 'leftHandDone',
                          step: 'Step 2b',
                          title: '左手だけゆっくりマスター',
                          desc: `目安 ${Math.max(40, Math.round(targetBpm * 0.6))} BPM で伴奏やパッセージを安定させる`,
                          bpmHint: Math.max(40, Math.round(targetBpm * 0.6)),
                        },
                        {
                          key: 'slowHandsDone',
                          step: 'Step 3',
                          title: '両手でゆっくり通す（60%）',
                          desc: `${Math.max(40, Math.round(targetBpm * 0.6))} BPM で止まらず最後まで両手を合わせる`,
                          bpmHint: Math.max(40, Math.round(targetBpm * 0.6)),
                        },
                      ] as const
                    ).map((item) => {
                      const done = progress.steps[item.key];
                      return (
                        <div
                          key={item.key}
                          className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                            done
                              ? 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-500/10'
                              : 'border-neutral-200/80 bg-white dark:border-neutral-800 dark:bg-neutral-900/30'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onToggleBasicStep(pieceId, item.key);
                              if (!done) engineRef.current?.playStepTick(settings.soundEffects);
                            }}
                            className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                          >
                            {done ? (
                              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                            ) : (
                              <Circle className="mt-0.5 h-5 w-5 shrink-0 text-neutral-300 dark:text-neutral-600" />
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-semibold uppercase text-neutral-400">
                                  {item.step}
                                </span>
                                <span
                                  className={`text-sm font-medium ${
                                    done
                                      ? 'text-neutral-500 line-through dark:text-neutral-400'
                                      : 'text-neutral-900 dark:text-neutral-100'
                                  }`}
                                >
                                  {item.title}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                                {item.desc}
                              </p>
                            </div>
                          </button>
                          {item.bpmHint && (
                            <button
                              type="button"
                              onClick={() => changeBpm(item.bpmHint)}
                              className="shrink-0 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 text-[11px] font-medium text-neutral-600 tabular-nums hover:border-indigo-400 hover:text-indigo-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
                            >
                              ♩={item.bpmHint}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Step 4: テンポ階段（Tempo Ladder） */}
                <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                        Step 4：テンポ階段（Tempo Ladder）
                      </h2>
                      <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                        各段で {settings.requiredStreak} 回連続ミスなく弾けたら次のテンポへ
                      </p>
                    </div>
                  </div>

                  {/* 階段リスト */}
                  <div className="mt-3 space-y-2">
                    {progress.tempoLadder.map((step) => {
                      const isSelected = activeLadderStep.percent === step.percent;
                      const isCleared = Boolean(step.clearedAt);
                      return (
                        <div
                          key={step.percent}
                          className={`rounded-xl border transition ${
                            isSelected
                              ? 'border-indigo-400 bg-indigo-50/40 dark:border-indigo-500/60 dark:bg-indigo-500/10'
                              : isCleared
                                ? 'border-emerald-200/80 bg-emerald-50/30 dark:border-emerald-500/25 dark:bg-emerald-500/5'
                                : 'border-neutral-200/80 bg-white dark:border-neutral-800 dark:bg-neutral-900/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedLadderPercent(step.percent);
                                changeBpm(step.targetBpm);
                              }}
                              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                            >
                              <span
                                className={`inline-flex h-7 w-11 shrink-0 items-center justify-center rounded-md text-xs font-semibold tabular-nums ${
                                  isCleared
                                    ? 'bg-emerald-500 text-white'
                                    : isSelected
                                      ? 'bg-indigo-600 text-white'
                                      : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                                }`}
                              >
                                {step.percent}%
                              </span>
                              <div className="min-w-0">
                                <span className="text-sm font-semibold text-neutral-900 tabular-nums dark:text-white">
                                  ♩ = {step.targetBpm} BPM
                                </span>
                                {step.percent === 100 && (
                                  <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                                    指定テンポ
                                  </span>
                                )}
                              </div>
                            </button>

                            {/* 連続成功ドット */}
                            <div className="flex shrink-0 items-center gap-1.5">
                              <div className="flex items-center gap-1">
                                {Array.from({ length: step.requiredStreak }).map((_, idx) => (
                                  <span
                                    key={idx}
                                    className={`h-2.5 w-2.5 rounded-full transition ${
                                      idx < step.streak || isCleared
                                        ? isCleared
                                          ? 'bg-emerald-500'
                                          : 'bg-indigo-500'
                                        : 'bg-neutral-200 dark:bg-neutral-700'
                                    }`}
                                  />
                                ))}
                              </div>
                              <button
                                type="button"
                                onClick={() => onToggleTempoStepComplete(pieceId, step.percent)}
                                title={isCleared ? 'クリア取消' : 'クリア済みにする'}
                                className="ml-1 rounded-md p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800"
                              >
                                <Check className={`h-4 w-4 ${isCleared ? 'text-emerald-500' : ''}`} />
                              </button>
                            </div>
                          </div>

                          {/* 選択中の段には押しやすい大きなチャレンジ操作バー */}
                          {isSelected && (
                            <div className="flex gap-2 border-t border-indigo-200/60 px-3 py-2.5 dark:border-indigo-500/20">
                              <button
                                type="button"
                                onClick={() => handleChallengeSuccess(step.percent, step.targetBpm)}
                                className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 text-xs font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.98]"
                              >
                                <Sparkles className="h-4 w-4" />
                                <span>
                                  ミスなく弾けた！ ({Math.min(step.streak, step.requiredStreak)}/{step.requiredStreak})
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onResetTempoStreak(pieceId, step.percent)}
                                disabled={step.streak === 0}
                                className="flex h-11 shrink-0 items-center justify-center gap-1 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>ミス</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Step 5: 最終制覇 */}
                <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                        Step 5：最終試験
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-neutral-900 dark:text-white">
                        指定テンポ（♩={targetBpm}）で音楽的に通し切る
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                        制覇すると7日後に復習クエストが届きます
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const wasCleared = progress.steps.finalCleared;
                        onToggleBasicStep(pieceId, 'finalCleared');
                        if (!wasCleared) {
                          engineRef.current?.playSuccessChime(settings.soundEffects);
                          onNotify(`🎉 No.${pieceId} を制覇しました！`);
                        }
                      }}
                      className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition active:scale-[0.98] ${
                        progress.steps.finalCleared
                          ? 'border border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      <Award className="h-4 w-4" />
                      <span>{progress.steps.finalCleared ? '制覇済み' : 'この曲を制覇！'}</span>
                    </button>
                  </div>
                </section>
              </div>
            )}

            {/* タブ2：苦手小節メモ */}
            {activeSubTab === 'weak' && (
              <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
                <form onSubmit={handleAddWeakSubmit} className="space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                    <input
                      type="text"
                      value={weakBars}
                      onChange={(e) => setWeakBars(e.target.value)}
                      placeholder="小節 (例: 9-12)"
                      className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-indigo-500 focus:bg-white focus:outline-none sm:col-span-1 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                    />
                    <input
                      type="text"
                      value={weakNote}
                      onChange={(e) => setWeakNote(e.target.value)}
                      placeholder="つまずくポイント・指使いメモ..."
                      className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-indigo-500 focus:bg-white focus:outline-none sm:col-span-3 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!weakNote.trim()}
                      className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-neutral-800 disabled:opacity-40 dark:bg-white dark:text-neutral-950"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>メモを追加</span>
                    </button>
                  </div>
                </form>

                <div className="mt-4 divide-y divide-neutral-100 dark:divide-neutral-800">
                  {progress.weakPoints.map((wp) => (
                    <div key={wp.id} className="flex items-start gap-2.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => onToggleWeakPoint(pieceId, wp.id)}
                        className="mt-0.5 shrink-0"
                        aria-label="解決切替"
                      >
                        {wp.resolved ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-neutral-300 dark:text-neutral-600" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        {wp.bars && (
                          <span className="mr-1.5 inline-block rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-semibold text-neutral-700 tabular-nums dark:bg-neutral-800 dark:text-neutral-300">
                            m.{wp.bars}
                          </span>
                        )}
                        <span
                          className={`break-words text-sm ${
                            wp.resolved
                              ? 'text-neutral-400 line-through'
                              : 'text-neutral-800 dark:text-neutral-100'
                          }`}
                        >
                          {wp.note}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteWeakPoint(pieceId, wp.id)}
                        aria-label="削除"
                        className="shrink-0 rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-rose-500 dark:hover:bg-neutral-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {progress.weakPoints.length === 0 && (
                    <p className="py-6 text-center text-xs text-neutral-400">
                      苦手な小節や指使いのコツをメモしておくと、翌日の練習がスムーズになります
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* タブ3：この曲の成長履歴 */}
            {activeSubTab === 'history' && (
              <section className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    達成BPMの推移
                  </h3>
                  <span className="text-xs text-neutral-500 tabular-nums">
                    自己ベスト: <strong className="text-neutral-900 dark:text-white">{progress.bestBpm || '-'} BPM</strong>
                  </span>
                </div>

                {chartPoints.length >= 2 ? (
                  <div className="rounded-lg border border-neutral-100 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/50">
                    <svg viewBox="0 0 300 90" className="h-24 w-full overflow-visible">
                      {(() => {
                        const minVal = Math.min(...chartPoints.map((c) => c.achievedBpm), targetBpm * 0.5);
                        const maxVal = Math.max(...chartPoints.map((c) => c.achievedBpm), targetBpm);
                        const range = Math.max(10, maxVal - minVal);
                        const toX = (i: number) =>
                          (i / (chartPoints.length - 1)) * 280 + 10;
                        const toY = (v: number) =>
                          76 - ((v - minVal) / range) * 62;
                        const targetY = toY(targetBpm);
                        const pts = chartPoints
                          .map((c, i) => `${toX(i)},${toY(c.achievedBpm)}`)
                          .join(' ');
                        return (
                          <>
                            <line
                              x1="10"
                              y1={targetY}
                              x2="290"
                              y2={targetY}
                              stroke="currentColor"
                              strokeDasharray="4 4"
                              className="text-emerald-400/70"
                            />
                            <polyline
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={pts}
                              className="text-indigo-500"
                            />
                            {chartPoints.map((c, i) => (
                              <circle
                                key={c.id}
                                cx={toX(i)}
                                cy={toY(c.achievedBpm)}
                                r="3.5"
                                className="fill-indigo-600 dark:fill-indigo-400"
                              />
                            ))}
                          </>
                        );
                      })()}
                    </svg>
                    <p className="mt-1 text-right text-[10px] text-emerald-600 dark:text-emerald-400">
                      破線：目標 {targetBpm} BPM
                    </p>
                  </div>
                ) : (
                  <p className="rounded-lg bg-neutral-50 p-3 text-center text-xs text-neutral-400 dark:bg-neutral-900/50">
                    練習を2回以上記録するとBPM成長グラフが表示されます
                  </p>
                )}

                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {pieceSessions.slice(0, 15).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 py-2 text-xs tabular-nums"
                    >
                      <span className="text-neutral-500 dark:text-neutral-400">{s.date}</span>
                      <span className="font-semibold text-neutral-900 dark:text-white">
                        {s.achievedBpm} BPM
                      </span>
                      <span className="text-neutral-500 dark:text-neutral-400">
                        {formatDuration(s.durationSec)}
                      </span>
                    </div>
                  ))}
                  {pieceSessions.length === 0 && (
                    <p className="py-4 text-center text-xs text-neutral-400">
                      まだ練習ログがありません。メトロノーム下の「練習を記録」で残せます。
                    </p>
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
