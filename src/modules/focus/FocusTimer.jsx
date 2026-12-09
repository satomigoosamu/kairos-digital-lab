import React, { useState, useEffect, useRef, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';
import {
  TIMER_MODES,
  TIMER_STATUS,
  TIMER_ACTIONS,
  DURATION_LIMITS,
  createInitialTimerState,
  transitionTimerState,
  validateMinutesInput,
  requiresProgressDiscardConfirmation,
  getRecommendedNextMode,
  formatCountdown,
  formatAccumulatedMinutes,
  calculateProgressRatio,
} from './focusTimerCore.js';

const MODE_METADATA = {
  [TIMER_MODES.FOCUS]: {
    label: '專注模式',
    shortLabel: '專注',
    badge: 'FOCUS',
    description: '計入本階段專注統計',
  },
  [TIMER_MODES.SHORT_BREAK]: {
    label: '短休息',
    shortLabel: '短休息',
    badge: 'SHORT BREAK',
    description: '恢復節奏・不計入專注時長',
  },
  [TIMER_MODES.LONG_BREAK]: {
    label: '長休息',
    shortLabel: '長休息',
    badge: 'LONG BREAK',
    description: '深度放鬆・不計入專注時長',
  },
};

const STATUS_LABELS = {
  [TIMER_STATUS.IDLE]: '待命就緒',
  [TIMER_STATUS.RUNNING]: '計時進行中',
  [TIMER_STATUS.PAUSED]: '已暫停',
  [TIMER_STATUS.COMPLETED]: '本輪已完成',
};

/**
 * G17 Focus Timer — Standalone React Component (G17-R1)
 * Follows parent Tailwind `dark` class. Pure in-memory session state.
 *
 * @param {Object} props
 * @param {{ focus?: number, shortBreak?: number, longBreak?: number }} [props.initialDurations]
 * @param {(summary: { sessionId: string, mode: string, durationMinutes: number, completedAt: number, completedFocusRounds: number, totalFocusedMinutes: number }) => void} [props.onSessionComplete]
 * @param {(mode: string) => void} [props.onModeChange]
 * @param {string} [props.className]
 */
export default function FocusTimer({
  initialDurations,
  onSessionComplete,
  onModeChange,
  className = '',
  compact = false,
  quickReadout,
  onOpenFull,
  onActivityChange,
}) {
  const instanceId = useId();

  const [timerState, setTimerState] = useState(() =>
    createInitialTimerState(initialDurations, Date.now())
  );

  // Custom duration drawer & form state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [draftInputs, setDraftInputs] = useState(() => ({
    [TIMER_MODES.FOCUS]: String(timerState.durationsMin[TIMER_MODES.FOCUS]),
    [TIMER_MODES.SHORT_BREAK]: String(timerState.durationsMin[TIMER_MODES.SHORT_BREAK]),
    [TIMER_MODES.LONG_BREAK]: String(timerState.durationsMin[TIMER_MODES.LONG_BREAK]),
  }));
  const [inputErrors, setInputErrors] = useState({});

  // Inline confirmation prompt when discarding RUNNING or PAUSED progress
  const [pendingConfirmAction, setPendingConfirmAction] = useState(null);
  const confirmedActionLockRef = useRef(null);

  // Deduplication & latest-ref guards for external callbacks (Strict Mode & rapid-click safe)
  const notifiedSessionIdsRef = useRef(new Set());
  const onSessionCompleteRef = useRef(onSessionComplete);
  useEffect(() => {
    onSessionCompleteRef.current = onSessionComplete;
  }, [onSessionComplete]);

  const lastNotifiedModeRef = useRef(timerState.mode);
  const onModeChangeRef = useRef(onModeChange);
  useEffect(() => {
    onModeChangeRef.current = onModeChange;
  }, [onModeChange]);

  // Synchronize draft inputs whenever committed durations change
  useEffect(() => {
    setDraftInputs({
      [TIMER_MODES.FOCUS]: String(timerState.durationsMin[TIMER_MODES.FOCUS]),
      [TIMER_MODES.SHORT_BREAK]: String(timerState.durationsMin[TIMER_MODES.SHORT_BREAK]),
      [TIMER_MODES.LONG_BREAK]: String(timerState.durationsMin[TIMER_MODES.LONG_BREAK]),
    });
  }, [timerState.durationsMin]);

  // Pure dispatch helper: timestamp is ALWAYS captured outside setTimerState updater
  const dispatchTransition = useCallback((action, explicitNow) => {
    const capturedNow = typeof explicitNow === 'number' ? explicitNow : Date.now();
    setTimerState((prev) => {
      const { state: nextState } = transitionTimerState(prev, action, capturedNow);
      return nextState;
    });
  }, []);

  // Notify onModeChange strictly after state confirms an actual mode transition
  useEffect(() => {
    if (timerState.mode !== lastNotifiedModeRef.current) {
      lastNotifiedModeRef.current = timerState.mode;
      if (typeof onModeChangeRef.current === 'function') {
        onModeChangeRef.current(timerState.mode);
      }
    }
  }, [timerState.mode]);

  // Notify onSessionComplete strictly once per completed sessionId,
  // even if the user immediately clicks RESET or START_NEXT right after completion
  useEffect(() => {
    const record = timerState.lastCompletedSession;
    if (
      record &&
      record.sessionId &&
      !notifiedSessionIdsRef.current.has(record.sessionId)
    ) {
      notifiedSessionIdsRef.current.add(record.sessionId);
      if (typeof onSessionCompleteRef.current === 'function') {
        onSessionCompleteRef.current({
          ...record,
          completedFocusRounds: timerState.completedFocusRounds,
          totalFocusedMinutes: timerState.totalFocusedMinutes,
        });
      }
    }
  }, [
    timerState.lastCompletedSession,
    timerState.completedFocusRounds,
    timerState.totalFocusedMinutes,
  ]);

  // Clear pending confirmation automatically if the timer reaches COMPLETED while prompt is open
  useEffect(() => {
    if (timerState.status === TIMER_STATUS.COMPLETED && pendingConfirmAction) {
      setPendingConfirmAction(null);
      confirmedActionLockRef.current = null;
    }
  }, [timerState.status, pendingConfirmAction]);

  // Interval + visibilitychange synchronization (active only while RUNNING)
  useEffect(() => {
    if (timerState.status !== TIMER_STATUS.RUNNING) {
      return undefined;
    }

    const syncNow = () => {
      const tickNow = Date.now();
      setTimerState((prev) => {
        if (prev.status !== TIMER_STATUS.RUNNING) return prev;
        const { state: nextState } = transitionTimerState(
          prev,
          { type: TIMER_ACTIONS.TICK },
          tickNow
        );
        return nextState;
      });
    };

    const intervalId = window.setInterval(syncNow, 250);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [timerState.status, timerState.sessionId]);

  const isRunning = timerState.status === TIMER_STATUS.RUNNING;
  const isPaused = timerState.status === TIMER_STATUS.PAUSED;
  const isCompleted = timerState.status === TIMER_STATUS.COMPLETED;

  // Guarded execution for actions that may discard RUNNING or PAUSED progress
  const executeWithDiscardGuard = (actionObj, label, options = {}) => {
    const { allowWhileRunning = false, onConfirmedExtra } = options;

    if (isRunning && !allowWhileRunning) {
      return;
    }

    if (requiresProgressDiscardConfirmation(timerState)) {
      const confirmToken = `${actionObj.type}-${timerState.sessionId}`;
      confirmedActionLockRef.current = null;
      setPendingConfirmAction({
        token: confirmToken,
        label,
        execute: () => {
          // Guard against rapid double clicks on confirm button
          if (confirmedActionLockRef.current === confirmToken) {
            return;
          }
          confirmedActionLockRef.current = confirmToken;
          const confirmNow = Date.now();
          dispatchTransition(actionObj, confirmNow);
          if (typeof onConfirmedExtra === 'function') {
            onConfirmedExtra();
          }
          setPendingConfirmAction(null);
        },
      });
      return;
    }

    setPendingConfirmAction(null);
    confirmedActionLockRef.current = null;
    dispatchTransition(actionObj, Date.now());
    if (typeof onConfirmedExtra === 'function') {
      onConfirmedExtra();
    }
  };

  const handleModeSelect = (targetMode) => {
    // Strictly forbidden while RUNNING
    if (isRunning) return;
    if (targetMode === timerState.mode && timerState.status === TIMER_STATUS.IDLE) {
      return;
    }

    executeWithDiscardGuard(
      { type: TIMER_ACTIONS.SWITCH_MODE, payload: { mode: targetMode } },
      `切換至「${MODE_METADATA[targetMode].label}」將放棄目前暫停中的倒數進度`,
      { allowWhileRunning: false }
    );
  };

  const handleStart = () => {
    setPendingConfirmAction(null);
    confirmedActionLockRef.current = null;
    setIsSettingsOpen(false);
    dispatchTransition({ type: TIMER_ACTIONS.START }, Date.now());
  };

  const handlePause = () => {
    setPendingConfirmAction(null);
    confirmedActionLockRef.current = null;
    dispatchTransition({ type: TIMER_ACTIONS.PAUSE }, Date.now());
  };

  const handleResume = () => {
    setPendingConfirmAction(null);
    confirmedActionLockRef.current = null;
    setIsSettingsOpen(false);
    dispatchTransition({ type: TIMER_ACTIONS.RESUME }, Date.now());
  };

  const handleReset = () => {
    if (timerState.status === TIMER_STATUS.IDLE) return;
    executeWithDiscardGuard(
      { type: TIMER_ACTIONS.RESET },
      isRunning
        ? '計時仍在進行中，重設將放棄本輪倒數進度'
        : '重設目前計時器將清空本輪已進行的倒數進度',
      { allowWhileRunning: true }
    );
  };

  const handleStartNextRound = (nextMode) => {
    setPendingConfirmAction(null);
    confirmedActionLockRef.current = null;
    setIsSettingsOpen(false);
    dispatchTransition(
      {
        type: TIMER_ACTIONS.START_NEXT,
        payload: { nextMode },
      },
      Date.now()
    );
  };

  const handleDraftChange = (modeKey, rawValue) => {
    setDraftInputs((prev) => ({ ...prev, [modeKey]: rawValue }));
    const check = validateMinutesInput(rawValue);
    setInputErrors((prev) => ({
      ...prev,
      [modeKey]: check.valid ? null : check.error,
    }));
  };

  const handleApplyDurations = (e) => {
    e.preventDefault();
    if (isRunning) return;

    const validated = {};
    const nextErrors = {};
    let hasError = false;

    for (const modeKey of Object.values(TIMER_MODES)) {
      const check = validateMinutesInput(draftInputs[modeKey]);
      if (!check.valid) {
        nextErrors[modeKey] = check.error;
        hasError = true;
      } else {
        validated[modeKey] = check.value;
        nextErrors[modeKey] = null;
      }
    }

    setInputErrors(nextErrors);
    if (hasError) {
      return;
    }

    executeWithDiscardGuard(
      { type: TIMER_ACTIONS.UPDATE_DURATIONS, payload: { durations: validated } },
      '套用新時間設定將重設目前暫停中的倒數進度',
      {
        allowWhileRunning: false,
        onConfirmedExtra: () => {
          setIsSettingsOpen(false);
        },
      }
    );
  };

  // Visual calculations
  const countdown = formatCountdown(timerState.remainingMs);
  const progressRatio = calculateProgressRatio(
    timerState.remainingMs,
    timerState.totalDurationMs
  );
  const activeMeta = MODE_METADATA[timerState.mode];
  const recommendedNextMode = getRecommendedNextMode(
    timerState.mode,
    timerState.completedFocusRounds
  );
  const recommendedNextMeta = MODE_METADATA[recommendedNextMode];

  // SVG Ring Geometry
  const ringSize = 236;
  const strokeWidth = 6;
  const radius = (ringSize - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const activity = isRunning || isPaused;
  useEffect(() => { onActivityChange?.(activity); }, [activity, onActivityChange]);

  const isFocusMode = timerState.mode === TIMER_MODES.FOCUS;
  const confirmHeadingId = `${instanceId}-confirm-heading`;

  if (compact) {
    const buttonText = isRunning ? '暫停' : timerState.status === TIMER_STATUS.PAUSED ? '繼續' : timerState.status === TIMER_STATUS.COMPLETED ? '設定' : '開始';
    const apply = isRunning ? handlePause : timerState.status === TIMER_STATUS.PAUSED ? handleResume : timerState.status === TIMER_STATUS.COMPLETED ? onOpenFull : handleStart;
    return <>{quickReadout && (isRunning || isPaused) && createPortal(<span aria-hidden="true" className="font-mono text-xs tabular-nums">{countdown.text}</span>,quickReadout)}<section aria-label="番茄鐘快捷欄" className="flex flex-wrap items-center justify-between gap-1 border border-zinc-200 bg-white px-3 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] shadow-lg dark:border-zinc-700 dark:bg-obsidian-surface lg:flex-col lg:items-stretch lg:rounded-xl lg:p-2">
      <button type="button" onClick={onOpenFull} className="min-h-11 rounded-lg px-2 text-xs font-semibold focus-visible:outline focus-visible:outline-gold">番茄鐘 · {activeMeta.shortLabel}</button>
      <span className="font-mono text-lg tabular-nums lg:text-center" aria-label={`剩餘 ${countdown.minutes} 分 ${countdown.seconds} 秒`}>{countdown.text}</span>
      <button type="button" onClick={apply} aria-label={`${buttonText}快捷番茄鐘`} className="min-h-11 rounded-lg border border-gold/70 px-3 text-xs font-semibold focus-visible:outline focus-visible:outline-gold">{buttonText}</button>
    </section></>;
  }

  return (
    <section
      aria-label="番茄鐘與專注計時器"
      className={`w-full max-w-md mx-auto rounded-xl border border-[#E4E4E7] bg-[#FFFFFF] text-[#18181B] dark:border-[#2E2E34] dark:bg-[#1E1E22] dark:text-[#FAF9F6] transition-colors ${className}`}
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4E4E7] dark:border-[#2E2E34]">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              isRunning
                ? 'bg-[#C5A059]'
                : isPaused
                  ? 'bg-[#71717A]'
                  : isCompleted
                    ? 'bg-[#C5A059]'
                    : 'bg-[#A1A1AA] dark:bg-[#52525B]'
            }`}
            aria-hidden="true"
          />
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-[#18181B] dark:text-[#FAF9F6]">
              專注計時器
            </h2>
            <p className="font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
              {activeMeta.badge} · {STATUS_LABELS[timerState.status]}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isRunning}
          onClick={() => {
            setPendingConfirmAction(null);
            confirmedActionLockRef.current = null;
            setIsSettingsOpen((prev) => !prev);
          }}
          aria-expanded={isSettingsOpen}
          title={isRunning ? '計時進行中無法修改時間設定' : '自訂各模式分鐘數'}
          className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#E4E4E7] dark:border-[#2E2E34] text-xs font-medium text-[#18181B] dark:text-[#FAF9F6] hover:bg-[#FAF9F6] dark:hover:bg-[#121214] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {isSettingsOpen ? '關閉設定' : '自訂時間'}
        </button>
      </div>

      {/* Mode Switcher (Accessible button group with aria-pressed) */}
      <div className="px-5 pt-4">
        <div
          role="group"
          aria-label="計時模式切換"
          className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#FAF9F6] dark:bg-[#121214] border border-[#E4E4E7] dark:border-[#2E2E34]"
        >
          {Object.values(TIMER_MODES).map((modeKey) => {
            const meta = MODE_METADATA[modeKey];
            const isSelected = timerState.mode === modeKey;
            const mins = timerState.durationsMin[modeKey];

            return (
              <button
                key={modeKey}
                type="button"
                aria-pressed={isSelected}
                disabled={isRunning}
                onClick={() => handleModeSelect(modeKey)}
                className={`min-h-[44px] px-2 py-2 rounded-md text-xs font-medium transition-colors flex flex-col items-center justify-center leading-tight ${
                  isSelected
                    ? 'bg-[#FFFFFF] dark:bg-[#1E1E22] text-[#18181B] dark:text-[#FAF9F6] border border-[#C5A059] font-semibold'
                    : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAF9F6] border border-transparent'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <span>{meta.shortLabel}</span>
                <span className="font-mono tabular-nums text-[11px] mt-0.5 opacity-80">
                  {mins}m
                </span>
              </button>
            );
          })}
        </div>
        {isRunning && (
          <p className="mt-1.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA] text-center">
            計時進行中，已鎖定模式切換與時間設定（可點擊重設）
          </p>
        )}
      </div>

      {/* Collapsible Duration Settings Drawer */}
      {isSettingsOpen && !isRunning && (
        <form
          onSubmit={handleApplyDurations}
          noValidate
          className="mx-5 mt-4 p-4 rounded-lg border border-[#E4E4E7] dark:border-[#2E2E34] bg-[#FAF9F6] dark:bg-[#121214]"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#18181B] dark:text-[#FAF9F6]">
              自訂模式時間（1–120 分鐘整數）
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {Object.values(TIMER_MODES).map((modeKey) => {
              const meta = MODE_METADATA[modeKey];
              const inputId = `${instanceId}-duration-${modeKey}`;
              const err = inputErrors[modeKey];

              return (
                <div key={modeKey} className="flex flex-col">
                  <label
                    htmlFor={inputId}
                    className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] mb-1"
                  >
                    {meta.shortLabel}（分）
                  </label>
                  <input
                    id={inputId}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    aria-label={`${meta.shortLabel}分鐘數`}
                    value={draftInputs[modeKey]}
                    onChange={(e) => handleDraftChange(modeKey, e.target.value)}
                    aria-invalid={Boolean(err)}
                    className={`w-full min-h-[44px] px-2.5 py-2 rounded-md border font-mono tabular-nums text-sm bg-[#FFFFFF] dark:bg-[#1E1E22] text-[#18181B] dark:text-[#FAF9F6] focus:outline-none ${
                      err
                        ? 'border-red-600 dark:border-red-400'
                        : 'border-[#E4E4E7] dark:border-[#2E2E34] focus:border-[#C5A059]'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Explicit Validation Errors (Never silently clamped) */}
          {Object.values(inputErrors).some(Boolean) && (
            <div role="alert" className="mt-2.5 space-y-1">
              {Object.entries(inputErrors).map(([modeKey, errMsg]) =>
                errMsg ? (
                  <p
                    key={modeKey}
                    className="text-xs text-red-700 dark:text-red-400"
                  >
                    {MODE_METADATA[modeKey].shortLabel}：{errMsg}
                  </p>
                ) : null
              )}
            </div>
          )}

          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setInputErrors({});
                setDraftInputs({
                  [TIMER_MODES.FOCUS]: String(timerState.durationsMin[TIMER_MODES.FOCUS]),
                  [TIMER_MODES.SHORT_BREAK]: String(timerState.durationsMin[TIMER_MODES.SHORT_BREAK]),
                  [TIMER_MODES.LONG_BREAK]: String(timerState.durationsMin[TIMER_MODES.LONG_BREAK]),
                });
                setIsSettingsOpen(false);
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-md border border-[#E4E4E7] dark:border-[#2E2E34] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAF9F6]"
            >
              取消
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-md bg-[#18181B] dark:bg-[#C5A059] text-[#FAF9F6] dark:text-[#18181B] text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              套用時間設定
            </button>
          </div>
        </form>
      )}

      {/* Circular Countdown Display (No per-second aria-live spam) */}
      <div className="px-5 pt-6 pb-4 flex flex-col items-center">
        <div className="relative flex items-center justify-center">
          <svg
            width={ringSize}
            height={ringSize}
            viewBox={`0 0 ${ringSize} ${ringSize}`}
            className="-rotate-90"
            aria-hidden="true"
          >
            {/* Background Track */}
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              strokeWidth={strokeWidth}
              className="stroke-[#E4E4E7] dark:stroke-[#2E2E34]"
            />
            {/* Foreground Progress */}
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className={
                isFocusMode
                  ? 'stroke-[#C5A059] transition-[stroke-dashoffset] duration-200 ease-linear'
                  : 'stroke-[#71717A] dark:stroke-[#A1A1AA] transition-[stroke-dashoffset] duration-200 ease-linear'
              }
            />
          </svg>

          {/* Center Numeric Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span
              className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-medium mb-2 border ${
                isFocusMode
                  ? 'border-[#C5A059]/60 text-[#18181B] dark:text-[#FAF9F6] bg-[#FAF9F6] dark:bg-[#121214]'
                  : 'border-[#E4E4E7] dark:border-[#2E2E34] text-[#52525B] dark:text-[#A1A1AA] bg-[#FAF9F6] dark:bg-[#121214]'
              }`}
            >
              {activeMeta.label}
            </span>

            <div
              aria-label={`剩餘時間 ${countdown.minutes} 分 ${countdown.seconds} 秒`}
              className="font-mono tabular-nums text-5xl sm:text-[54px] font-semibold tracking-tight text-[#18181B] dark:text-[#FAF9F6] leading-none"
            >
              {countdown.text}
            </div>

            <span className="mt-2.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
              {activeMeta.description}
            </span>
          </div>
        </div>
      </div>

      {/* Inline Non-Modal Confirmation Banner (RUNNING / PAUSED progress protection) */}
      {pendingConfirmAction && (
        <div
          role="region"
          aria-labelledby={confirmHeadingId}
          aria-live="assertive"
          className="mx-5 mb-4 p-3.5 rounded-lg border border-[#C5A059] bg-[#FAF9F6] dark:bg-[#121214]"
        >
          <p
            id={confirmHeadingId}
            className="text-xs font-medium text-[#18181B] dark:text-[#FAF9F6]"
          >
            {pendingConfirmAction.label}，確定要繼續嗎？
          </p>
          <div className="mt-2.5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setPendingConfirmAction(null);
                confirmedActionLockRef.current = null;
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-md border border-[#E4E4E7] dark:border-[#2E2E34] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAF9F6]"
            >
              保留進度
            </button>
            <button
              type="button"
              onClick={pendingConfirmAction.execute}
              className="min-h-[44px] px-3.5 py-2 rounded-md bg-[#18181B] dark:bg-[#C5A059] text-[#FAF9F6] dark:text-[#18181B] text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              確認放棄並執行
            </button>
          </div>
        </div>
      )}

      {/* Completion Banner (aria-live announcement, manual start for next round) */}
      {isCompleted && (
        <div
          role="status"
          aria-live="polite"
          className="mx-5 mb-4 p-4 rounded-lg border border-[#C5A059] bg-[#FAF9F6] dark:bg-[#121214]"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#18181B] dark:text-[#FAF9F6]">
                {activeMeta.label}已完成（{timerState.lastCompletedSession?.durationMinutes ?? timerState.durationsMin[timerState.mode]} 分鐘）
              </p>
              <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] mt-1">
                {isFocusMode
                  ? '本輪專注已計入統計。請選擇是否開始休息或下一輪專注。'
                  : '休息結束，準備好後請手動開始下一輪專注。'}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleStartNextRound(recommendedNextMode)}
              className="min-h-[44px] flex-1 px-4 py-2 rounded-lg bg-[#18181B] dark:bg-[#C5A059] text-[#FAF9F6] dark:text-[#18181B] text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              開始{recommendedNextMeta.label}（{timerState.durationsMin[recommendedNextMode]} 分鐘）
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#E4E4E7] dark:border-[#2E2E34] text-xs font-medium text-[#18181B] dark:text-[#FAF9F6] hover:bg-[#FFFFFF] dark:hover:bg-[#1E1E22]"
            >
              回到待機
            </button>
          </div>
        </div>
      )}

      {/* Primary Control Buttons (Minimum 44px height) */}
      {!isCompleted && (
        <div className="px-5 pb-5 flex items-center gap-3">
          {timerState.status === TIMER_STATUS.IDLE && (
            <button
              type="button"
              onClick={handleStart}
              className="min-h-[44px] flex-1 px-5 py-2.5 rounded-lg bg-[#18181B] dark:bg-[#C5A059] text-[#FAF9F6] dark:text-[#18181B] text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              開始{activeMeta.shortLabel}
            </button>
          )}

          {isRunning && (
            <button
              type="button"
              onClick={handlePause}
              className="min-h-[44px] flex-1 px-5 py-2.5 rounded-lg bg-[#18181B] dark:bg-[#C5A059] text-[#FAF9F6] dark:text-[#18181B] text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              暫停
            </button>
          )}

          {isPaused && (
            <button
              type="button"
              onClick={handleResume}
              className="min-h-[44px] flex-1 px-5 py-2.5 rounded-lg bg-[#18181B] dark:bg-[#C5A059] text-[#FAF9F6] dark:text-[#18181B] text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              繼續{activeMeta.shortLabel}
            </button>
          )}

          <button
            type="button"
            disabled={timerState.status === TIMER_STATUS.IDLE}
            onClick={handleReset}
            className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#E4E4E7] dark:border-[#2E2E34] text-sm font-medium text-[#18181B] dark:text-[#FAF9F6] hover:bg-[#FAF9F6] dark:hover:bg-[#121214] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            重設
          </button>
        </div>
      )}

      {/* Session Statistics & Ephemeral Storage Notice */}
      <div className="px-5 py-4 border-t border-[#E4E4E7] dark:border-[#2E2E34] bg-[#FAF9F6]/60 dark:bg-[#121214]/60 rounded-b-xl">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg border border-[#E4E4E7] dark:border-[#2E2E34] bg-[#FFFFFF] dark:bg-[#1E1E22]">
            <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
              本次完成專注輪數
            </p>
            <p className="mt-1 font-mono tabular-nums text-lg font-semibold text-[#18181B] dark:text-[#FAF9F6]">
              {timerState.completedFocusRounds}{' '}
              <span className="text-xs font-normal text-[#52525B] dark:text-[#A1A1AA]">
                輪
              </span>
            </p>
          </div>

          <div className="p-3 rounded-lg border border-[#E4E4E7] dark:border-[#2E2E34] bg-[#FFFFFF] dark:bg-[#1E1E22]">
            <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
              本次累計專注時間
            </p>
            <p className="mt-1 font-mono tabular-nums text-lg font-semibold text-[#18181B] dark:text-[#FAF9F6]">
              {formatAccumulatedMinutes(timerState.totalFocusedMinutes)}
            </p>
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
          統計口徑：僅計入自然倒數歸零的「專注模式」輪次（休息與提前重設不計入）。紀錄僅暫存於目前頁面記憶體，重新整理或關閉計時器元件後資料將清空。
        </p>
      </div>
    </section>
  );
}
