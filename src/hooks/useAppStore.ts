import { useCallback, useEffect, useState } from 'react';
import { PIECE_MAP } from '../data/pieces';
import type {
  AppData,
  AppSettings,
  PieceProgress,
  PieceSteps,
  TimeSignature,
} from '../types';
import {
  addDaysToDateString,
  buildTempoLadder,
  computePieceStatus,
  createDefaultProgress,
  createInitialAppData,
  formatLocalDate,
  getTargetBpm,
  loadAppData,
  saveAppData,
} from '../utils/storage';

export function useAppStore() {
  const [data, setData] = useState<AppData>(() => loadAppData());

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // テーマ反映
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const mode = data.settings.theme;
      const isDark =
        mode === 'dark' ||
        (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', isDark);
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [data.settings.theme]);

  const getProgress = useCallback(
    (pieceId: number): PieceProgress => {
      return (
        data.progressById[pieceId] ??
        createDefaultProgress(pieceId, data.settings.requiredStreak)
      );
    },
    [data.progressById, data.settings.requiredStreak],
  );

  const mutatePiece = useCallback(
    (pieceId: number, updater: (prev: PieceProgress) => PieceProgress) => {
      setData((prev) => {
        const current =
          prev.progressById[pieceId] ??
          createDefaultProgress(pieceId, prev.settings.requiredStreak);
        const updated = updater(current);
        updated.status = computePieceStatus(updated);
        return {
          ...prev,
          progressById: {
            ...prev.progressById,
            [pieceId]: updated,
          },
        };
      });
    },
    [],
  );

  const togglePin = useCallback((pieceId: number): boolean => {
    let changed = true;
    setData((prev) => {
      const current =
        prev.progressById[pieceId] ??
        createDefaultProgress(pieceId, prev.settings.requiredStreak);
      if (!current.pinned) {
        const pinnedCount = Object.values(prev.progressById).filter((p) => p.pinned).length;
        if (pinnedCount >= 3) {
          changed = false;
          return prev;
        }
      }
      const next: PieceProgress = { ...current, pinned: !current.pinned };
      next.status = computePieceStatus(next);
      return {
        ...prev,
        progressById: {
          ...prev.progressById,
          [pieceId]: next,
        },
      };
    });
    return changed;
  }, []);

  const toggleBasicStep = useCallback(
    (pieceId: number, stepKey: keyof PieceSteps) => {
      const today = formatLocalDate();
      mutatePiece(pieceId, (prev) => {
        const nextVal = !prev.steps[stepKey];
        const steps = { ...prev.steps, [stepKey]: nextVal };
        const piece = PIECE_MAP[pieceId];
        const targetBpm = getTargetBpm(piece, prev);

        let clearedAt = prev.clearedAt;
        let nextReviewAt = prev.nextReviewAt;
        let bestBpm = prev.bestBpm;
        let masteredAt = prev.masteredAt;

        if (stepKey === 'finalCleared') {
          if (nextVal) {
            clearedAt = clearedAt ?? new Date().toISOString();
            nextReviewAt = addDaysToDateString(today, 7);
            bestBpm = Math.max(bestBpm, targetBpm);
          } else {
            clearedAt = undefined;
            masteredAt = undefined;
            nextReviewAt = undefined;
          }
        } else if (stepKey === 'slowHandsDone' && nextVal) {
          bestBpm = Math.max(bestBpm, Math.round(targetBpm * 0.6));
        }

        return {
          ...prev,
          steps,
          bestBpm,
          clearedAt,
          masteredAt,
          nextReviewAt,
          lastPracticedAt: new Date().toISOString(),
        };
      });
    },
    [mutatePiece],
  );

  const incrementTempoStreak = useCallback(
    (pieceId: number, percent: number): { stepJustCleared: boolean; pieceJustCleared: boolean } => {
      let stepJustCleared = false;
      let pieceJustCleared = false;
      const today = formatLocalDate();

      mutatePiece(pieceId, (prev) => {
        const ladder = prev.tempoLadder.map((step) => {
          if (step.percent !== percent) return step;
          const nextStreak = Math.min(step.requiredStreak, step.streak + 1);
          const nowCleared = nextStreak >= step.requiredStreak;
          if (nowCleared && !step.clearedAt) {
            stepJustCleared = true;
          }
          return {
            ...step,
            streak: nextStreak,
            clearedAt: nowCleared ? step.clearedAt ?? new Date().toISOString() : step.clearedAt,
          };
        });

        const touchedStep = ladder.find((s) => s.percent === percent);
        const bestBpm = Math.max(prev.bestBpm, touchedStep?.targetBpm ?? 0);
        const steps = { ...prev.steps };
        let clearedAt = prev.clearedAt;
        let nextReviewAt = prev.nextReviewAt;

        // 100%段クリア時は自動で最終制覇も達成
        if (percent === 100 && touchedStep?.clearedAt && !steps.finalCleared) {
          steps.finalCleared = true;
          clearedAt = new Date().toISOString();
          nextReviewAt = addDaysToDateString(today, 7);
          pieceJustCleared = true;
        }

        return {
          ...prev,
          steps,
          tempoLadder: ladder,
          bestBpm,
          clearedAt,
          nextReviewAt,
          lastPracticedAt: new Date().toISOString(),
        };
      });

      return { stepJustCleared, pieceJustCleared };
    },
    [mutatePiece],
  );

  const resetTempoStreak = useCallback(
    (pieceId: number, percent: number) => {
      mutatePiece(pieceId, (prev) => ({
        ...prev,
        tempoLadder: prev.tempoLadder.map((step) =>
          step.percent === percent ? { ...step, streak: 0 } : step,
        ),
      }));
    },
    [mutatePiece],
  );

  const toggleTempoStepComplete = useCallback(
    (pieceId: number, percent: number) => {
      const today = formatLocalDate();
      mutatePiece(pieceId, (prev) => {
        const ladder = prev.tempoLadder.map((step) => {
          if (step.percent !== percent) return step;
          if (step.clearedAt) {
            return { ...step, streak: 0, clearedAt: undefined };
          }
          return {
            ...step,
            streak: step.requiredStreak,
            clearedAt: new Date().toISOString(),
          };
        });
        const target = ladder.find((s) => s.percent === percent);
        const steps = { ...prev.steps };
        let clearedAt = prev.clearedAt;
        let nextReviewAt = prev.nextReviewAt;
        if (percent === 100 && target?.clearedAt && !steps.finalCleared) {
          steps.finalCleared = true;
          clearedAt = new Date().toISOString();
          nextReviewAt = addDaysToDateString(today, 7);
        }
        return {
          ...prev,
          steps,
          tempoLadder: ladder,
          bestBpm: target?.clearedAt ? Math.max(prev.bestBpm, target.targetBpm) : prev.bestBpm,
          clearedAt,
          nextReviewAt,
          lastPracticedAt: new Date().toISOString(),
        };
      });
    },
    [mutatePiece],
  );

  const completeReviewQuest = useCallback(
    (pieceId: number) => {
      const today = formatLocalDate();
      mutatePiece(pieceId, (prev) => {
        const nextCount = (prev.reviewCount ?? 0) + 1;
        // 1回目復習合格で殿堂入り＆次は30日後、以降は60日後
        const nextDays = nextCount === 1 ? 30 : 60;
        return {
          ...prev,
          reviewCount: nextCount,
          masteredAt: prev.masteredAt ?? new Date().toISOString(),
          nextReviewAt: addDaysToDateString(today, nextDays),
          lastPracticedAt: new Date().toISOString(),
        };
      });
    },
    [mutatePiece],
  );

  const updatePieceCustomSpec = useCallback(
    (pieceId: number, customTargetBpm?: number, customTimeSignature?: TimeSignature) => {
      mutatePiece(pieceId, (prev) => {
        const piece = PIECE_MAP[pieceId];
        const nextBpm = customTargetBpm ?? piece.defaultBpm;
        return {
          ...prev,
          customTargetBpm: customTargetBpm === piece.defaultBpm ? undefined : customTargetBpm,
          customTimeSignature:
            customTimeSignature === piece.timeSignature ? undefined : customTimeSignature,
          tempoLadder: buildTempoLadder(
            nextBpm,
            data.settings.requiredStreak,
            prev.tempoLadder,
          ),
        };
      });
    },
    [data.settings.requiredStreak, mutatePiece],
  );

  const addWeakPoint = useCallback(
    (pieceId: number, bars: string, note: string) => {
      if (!note.trim()) return;
      mutatePiece(pieceId, (prev) => ({
        ...prev,
        weakPoints: [
          {
            id: `wp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            bars: bars.trim(),
            note: note.trim(),
            resolved: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.weakPoints,
        ],
        lastPracticedAt: new Date().toISOString(),
      }));
    },
    [mutatePiece],
  );

  const toggleWeakPoint = useCallback(
    (pieceId: number, weakPointId: string) => {
      mutatePiece(pieceId, (prev) => ({
        ...prev,
        weakPoints: prev.weakPoints.map((w) =>
          w.id === weakPointId ? { ...w, resolved: !w.resolved } : w,
        ),
      }));
    },
    [mutatePiece],
  );

  const deleteWeakPoint = useCallback(
    (pieceId: number, weakPointId: string) => {
      mutatePiece(pieceId, (prev) => ({
        ...prev,
        weakPoints: prev.weakPoints.filter((w) => w.id !== weakPointId),
      }));
    },
    [mutatePiece],
  );

  const recordPracticeSession = useCallback(
    (pieceId: number, durationSec: number, achievedBpm: number, note?: string) => {
      if (durationSec < 10) return;
      const now = new Date();
      setData((prev) => {
        const current =
          prev.progressById[pieceId] ??
          createDefaultProgress(pieceId, prev.settings.requiredStreak);
        const updatedPiece: PieceProgress = {
          ...current,
          bestBpm: Math.max(current.bestBpm, achievedBpm),
          lastPracticedAt: now.toISOString(),
        };
        updatedPiece.status = computePieceStatus(updatedPiece);

        return {
          ...prev,
          progressById: {
            ...prev.progressById,
            [pieceId]: updatedPiece,
          },
          sessions: [
            {
              id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              pieceId,
              date: formatLocalDate(now),
              timestamp: now.toISOString(),
              durationSec,
              achievedBpm,
              note: note?.trim() || undefined,
            },
            ...prev.sessions,
          ],
        };
      });
    },
    [],
  );

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setData((prev) => {
      const nextSettings: AppSettings = { ...prev.settings, ...partial };
      let progressById = prev.progressById;
      if (
        partial.requiredStreak !== undefined &&
        partial.requiredStreak !== prev.settings.requiredStreak
      ) {
        progressById = { ...prev.progressById };
        for (const [key, prog] of Object.entries(progressById)) {
          const id = Number(key);
          const piece = PIECE_MAP[id];
          progressById[id] = {
            ...prog,
            tempoLadder: buildTempoLadder(
              getTargetBpm(piece, prog),
              nextSettings.requiredStreak,
              prog.tempoLadder,
            ),
          };
        }
      }
      return {
        ...prev,
        settings: nextSettings,
        progressById,
      };
    });
  }, []);

  const replaceAllData = useCallback((nextData: AppData) => {
    setData(nextData);
  }, []);

  const resetAllData = useCallback(() => {
    setData(createInitialAppData());
  }, []);

  return {
    data,
    getProgress,
    togglePin,
    toggleBasicStep,
    incrementTempoStreak,
    resetTempoStreak,
    toggleTempoStepComplete,
    completeReviewQuest,
    updatePieceCustomSpec,
    addWeakPoint,
    toggleWeakPoint,
    deleteWeakPoint,
    recordPracticeSession,
    updateSettings,
    replaceAllData,
    resetAllData,
  };
}
