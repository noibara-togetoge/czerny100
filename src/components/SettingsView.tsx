import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import type { AppData, AppSettings, MetronomeSound, ThemeMode } from '../types';
import { exportAppDataAsJson, validateImportJson } from '../utils/storage';

interface SettingsViewProps {
  data: AppData;
  canInstallPwa: boolean;
  isStandalone: boolean;
  onPromptInstallPwa: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onReplaceAllData: (nextData: AppData) => void;
  onResetAllData: () => void;
  onNotify: (message: string) => void;
}

export function SettingsView({
  data,
  canInstallPwa,
  isStandalone,
  onPromptInstallPwa,
  onUpdateSettings,
  onReplaceAllData,
  onResetAllData,
  onNotify,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<{
    data: AppData;
    summary: { activePieces: number; clearedPieces: number; sessionsCount: number };
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    exportAppDataAsJson(data);
    onNotify('バックアップ用 JSON をダウンロードしました');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportPreview(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = validateImportJson(text);
      if (!res.valid || !res.data || !res.summary) {
        setImportError(res.error ?? '読み込みに失敗しました');
        return;
      }
      setImportPreview({ data: res.data, summary: res.summary });
    } catch {
      setImportError('ファイルの読み込みに失敗しました');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = () => {
    if (!importPreview) return;
    onReplaceAllData(importPreview.data);
    setImportPreview(null);
    onNotify('JSON バックアップを復元しました');
  };

  const { settings } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl dark:text-white">
          設定・バックアップ
        </h1>
        <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
          すべてのデータはこの端末のブラウザ内に保存されます
        </p>
      </div>

      {/* Android ホーム画面追加（PWA アプリ化） */}
      <section className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
              Android ホーム画面に追加（アプリ化）
            </h2>
            {isStandalone ? (
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                アプリモード（PWA）で起動中です。オフラインでも動作します。
              </p>
            ) : (
              <>
                <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
                  ホーム画面に追加すると、アドレスバー無しのフルスクリーン専用アプリとしてオフラインでも使えます。
                </p>
                {canInstallPwa ? (
                  <button
                    type="button"
                    onClick={onPromptInstallPwa}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>ホーム画面にインストール</span>
                  </button>
                ) : (
                  <p className="mt-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                    Android Chrome の場合は右上のメニュー「⋮」→「ホーム画面に追加」または「アプリをインストール」を選択してください。
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* JSON バックアップ（エクスポート・インポート） */}
      <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
          JSON データバックアップ / 移行
        </h2>
        <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
          機種変更や定期バックアップのために、全100曲の進捗・メモ・練習ログを JSON で入出力できます。
        </p>

        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 text-xs font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            <Download className="h-4 w-4" />
            <span>JSON を書き出す（エクスポート）</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            <Upload className="h-4 w-4" />
            <span>JSON を読み込む（インポート）</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {importError && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            {importError}
          </div>
        )}

        {importPreview && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 dark:border-indigo-500/30 dark:bg-indigo-500/10">
            <p className="text-xs font-semibold text-neutral-900 dark:text-white">
              以下のバックアップを読み込みますか？（現在のデータは上書きされます）
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-neutral-600 tabular-nums dark:text-neutral-300">
              <span>着手済み: {importPreview.summary.activePieces} 曲</span>
              <span>制覇済み: {importPreview.summary.clearedPieces} 曲</span>
              <span>練習ログ: {importPreview.summary.sessionsCount} 件</span>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                このデータで復元
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 外観テーマ */}
      <section className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">テーマ</h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {(
            [
              { id: 'light', label: 'ライト', icon: Sun },
              { id: 'dark', label: 'ダーク', icon: Moon },
              { id: 'system', label: '自動', icon: Monitor },
            ] as { id: ThemeMode; label: string; icon: typeof Sun }[]
          ).map((item) => {
            const Icon = item.icon;
            const active = settings.theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onUpdateSettings({ theme: item.id })}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-medium transition ${
                  active
                    ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* メトロノーム・練習ルール */}
      <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-[#12151c]">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
          メトロノーム・練習ルール
        </h2>

        {/* 音色 */}
        <div>
          <label className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
            メトロノーム音色
          </label>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {(
              [
                { id: 'woodblock', label: 'ウッド' },
                { id: 'click', label: 'クリック' },
                { id: 'soft', label: 'ソフト' },
              ] as { id: MetronomeSound; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ metronomeSound: opt.id })}
                className={`rounded-lg border py-2 text-xs font-medium transition ${
                  settings.metronomeSound === opt.id
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-neutral-200 bg-white text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 音量 */}
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-neutral-600 dark:text-neutral-300">
              <Volume2 className="h-3.5 w-3.5" />
              音量
            </span>
            <span className="tabular-nums text-neutral-500">
              {Math.round(settings.metronomeVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={settings.metronomeVolume}
            onChange={(e) => onUpdateSettings({ metronomeVolume: Number(e.target.value) })}
            className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-neutral-200 accent-indigo-600 dark:bg-neutral-800"
          />
        </div>

        {/* 連続成功回数 & 週目標 */}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
              テンポ階段の連続回数
            </span>
            <select
              value={settings.requiredStreak}
              onChange={(e) => onUpdateSettings({ requiredStreak: Number(e.target.value) })}
              className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
            >
              {[2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} 回連続成功
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
              週の目標日数
            </span>
            <select
              value={settings.weeklyGoalDays}
              onChange={(e) => onUpdateSettings({ weeklyGoalDays: Number(e.target.value) })}
              className="mt-1.5 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
            >
              {[2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  週 {n} 日
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* トグル群 */}
        <div className="space-y-2.5 border-t border-neutral-100 pt-3 dark:border-neutral-800">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
                練習中の画面スリープ防止
              </p>
              <p className="text-[11px] text-neutral-500">
                譜面台に置いたスマホが途中で消灯するのを防ぎます
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ wakeLockEnabled: !settings.wakeLockEnabled })}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                settings.wakeLockEnabled
                  ? 'bg-indigo-600 text-white'
                  : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
              }`}
            >
              {settings.wakeLockEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
                達成サウンド演出
              </p>
              <p className="text-[11px] text-neutral-500">
                ステップ突破や制覇時に心地よいチャイムを鳴らします
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ soundEffects: !settings.soundEffects })}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                settings.soundEffects
                  ? 'bg-indigo-600 text-white'
                  : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
              }`}
            >
              {settings.soundEffects ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </section>

      {/* データ初期化 */}
      <section className="rounded-xl border border-rose-200/70 bg-white p-4 dark:border-rose-500/20 dark:bg-[#12151c]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-rose-600 dark:text-rose-400">
              データの初期化
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              進捗と練習履歴をすべて消去します（事前にJSON書き出し推奨）
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-200 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>初期化</span>
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"
              >
                やめる
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                  onNotify('すべてのデータを初期化しました');
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>完全に消去</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
