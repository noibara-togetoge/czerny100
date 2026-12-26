import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Gauge,
  Home,
  Settings,
} from 'lucide-react';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { PracticeStudioView } from './components/PracticeStudioView';
import { SettingsView } from './components/SettingsView';
import { StatsView } from './components/StatsView';
import { useAppStore } from './hooks/useAppStore';
import type { NavTab } from './types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'ホーム', icon: Home },
  { id: 'library', label: '100曲', icon: BookOpen },
  { id: 'practice', label: '練習', icon: Gauge },
  { id: 'stats', label: '成長', icon: BarChart3 },
  { id: 'settings', label: '設定', icon: Settings },
];

export default function App() {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activePieceId, setActivePieceId] = useState<number>(() => {
    const pinned = Object.values(store.data.progressById)
      .filter((p) => p.pinned)
      .sort((a, b) => a.pieceId - b.pieceId);
    return pinned[0]?.pieceId ?? 1;
  });

  // Toast通知
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Android PWAインストールイベント捕捉
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsStandalone(checkStandalone());

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handlePromptInstallPwa = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res.outcome === 'accepted') {
      notify('ホーム画面への追加を開始しました');
    }
    setDeferredPrompt(null);
  };

  const handleSelectPiece = useCallback((pieceId: number) => {
    setActivePieceId(pieceId);
    setActiveTab('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleTogglePin = useCallback(
    (pieceId: number) => {
      const ok = store.togglePin(pieceId);
      if (!ok) {
        notify('同時進行スロットは最大3曲までです');
      }
    },
    [notify, store],
  );

  const clearedCount = Object.values(store.data.progressById).filter(
    (p) => p.status === 'cleared' || p.status === 'mastered',
  ).length;

  return (
    <div className="min-h-dvh bg-[#fafafa] text-neutral-900 dark:bg-[#0b0d11] dark:text-neutral-100">
      {/* PC用スリム左サイドバー（md以上で表示） */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-neutral-200 bg-white md:flex dark:border-neutral-800 dark:bg-[#0f1218]">
        <div className="flex items-center gap-2.5 border-b border-neutral-100 px-5 py-4 dark:border-neutral-800/80">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-xs font-bold text-white dark:bg-white dark:text-neutral-950">
            100
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
              Czerny 100
            </p>
            <p className="text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
              {clearedCount} / 100 制覇
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0 });
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-neutral-900 text-white dark:bg-neutral-800 dark:text-white'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
                {item.id === 'practice' && (
                  <span className="ml-auto rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-indigo-600 dark:text-indigo-300">
                    No.{activePieceId}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-neutral-100 p-4 text-[11px] text-neutral-400 dark:border-neutral-800/80">
          Op.139 練習スタジオ・ローカル保存
        </div>
      </aside>

      {/* モバイル用コンパクトトップバー（md未満で表示） */}
      <header className="safe-pt sticky top-0 z-20 flex items-center justify-between border-b border-neutral-200/80 bg-white/90 px-4 py-2.5 backdrop-blur-md md:hidden dark:border-neutral-800/80 dark:bg-[#0f1218]/90">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-900 text-[11px] font-bold text-white dark:bg-white dark:text-neutral-950">
            100
          </span>
          <span className="text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
            Czerny 100
          </span>
        </button>
        <div className="flex items-center gap-2 text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
          <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 font-medium dark:border-neutral-800 dark:bg-neutral-900">
            {clearedCount}/100 制覇
          </span>
        </div>
      </header>

      {/* メインコンテンツ */}
      <div className="md:pl-60">
        <main className="mx-auto w-full max-w-5xl px-3.5 pt-4 pb-24 sm:px-6 md:px-8 md:pt-7 md:pb-12">
        {activeTab === 'home' && (
          <HomeView
            data={store.data}
            getProgress={store.getProgress}
            onSelectPiece={handleSelectPiece}
            onGoLibrary={() => {
              setActiveTab('library');
              window.scrollTo({ top: 0 });
            }}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            data={store.data}
            getProgress={store.getProgress}
            onSelectPiece={handleSelectPiece}
            onTogglePin={handleTogglePin}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeStudioView
            pieceId={activePieceId}
            progress={store.getProgress(activePieceId)}
            sessions={store.data.sessions}
            settings={store.data.settings}
            onSelectPiece={(id) => {
              setActivePieceId(id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onTogglePin={handleTogglePin}
            onToggleBasicStep={store.toggleBasicStep}
            onIncrementTempoStreak={store.incrementTempoStreak}
            onResetTempoStreak={store.resetTempoStreak}
            onToggleTempoStepComplete={store.toggleTempoStepComplete}
            onCompleteReviewQuest={store.completeReviewQuest}
            onUpdatePieceCustomSpec={store.updatePieceCustomSpec}
            onAddWeakPoint={store.addWeakPoint}
            onToggleWeakPoint={store.toggleWeakPoint}
            onDeleteWeakPoint={store.deleteWeakPoint}
            onRecordSession={store.recordPracticeSession}
            onNotify={notify}
          />
        )}

        {activeTab === 'stats' && <StatsView data={store.data} />}

        {activeTab === 'settings' && (
          <SettingsView
            data={store.data}
            canInstallPwa={Boolean(deferredPrompt)}
            isStandalone={isStandalone}
            onPromptInstallPwa={handlePromptInstallPwa}
            onUpdateSettings={store.updateSettings}
            onReplaceAllData={store.replaceAllData}
            onResetAllData={store.resetAllData}
            onNotify={notify}
          />
        )}
        </main>
      </div>

      {/* モバイル用固定ボトムナビ（md未満で表示） */}
      <nav
        aria-label="メインナビゲーション"
        className="safe-pb fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200/90 bg-white/95 backdrop-blur-md md:hidden dark:border-neutral-800/90 dark:bg-[#0f1218]/95"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 px-1 pt-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0 });
                }}
                className={`flex flex-col items-center justify-center rounded-lg py-1.5 transition ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                <span className="mt-0.5 text-[10px] font-medium leading-3">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* トースト通知 */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-6">
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/95 px-4 py-2.5 text-xs font-medium text-white shadow-lg backdrop-blur-xs dark:border-neutral-700 dark:bg-white dark:text-neutral-950">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
