/**
 * G17 Focus Timer Core (Pure JavaScript Engine & Finite State Machine)
 * Kairos Digital Lab — G17-R1
 * Zero external dependencies, deterministic timestamp calculation, monotonic countdown guard.
 */

export const TIMER_MODES = Object.freeze({
  FOCUS: 'focus',
  SHORT_BREAK: 'shortBreak',
  LONG_BREAK: 'longBreak',
});

export const TIMER_STATUS = Object.freeze({
  IDLE: 'IDLE',
  RUNNING: 'RUNNING',
  PAUSED: 'PAUSED',
  COMPLETED: 'COMPLETED',
});

export const TIMER_ACTIONS = Object.freeze({
  START: 'START',
  PAUSE: 'PAUSE',
  RESUME: 'RESUME',
  RESET: 'RESET',
  TICK: 'TICK',
  SWITCH_MODE: 'SWITCH_MODE',
  UPDATE_DURATIONS: 'UPDATE_DURATIONS',
  START_NEXT: 'START_NEXT',
});

export const DEFAULT_DURATIONS_MIN = Object.freeze({
  [TIMER_MODES.FOCUS]: 25,
  [TIMER_MODES.SHORT_BREAK]: 5,
  [TIMER_MODES.LONG_BREAK]: 15,
});

export const DURATION_LIMITS = Object.freeze({
  MIN: 1,
  MAX: 120,
});

const VALID_MODES = new Set(Object.values(TIMER_MODES));
const STRICT_DECIMAL_INT_REGEX = /^\s*[+-]?\d+\s*$/;

/**
 * Strictly validates a minute value into an integer within [1, 120].
 * Accepts ONLY finite integer numbers or strict base-10 integer strings.
 * Rejects booleans, arrays, objects, hex strings, scientific notation strings,
 * decimal/float values, Infinity, NaN, empty strings, and out-of-range numbers.
 * Never silently clamps or coerces invalid inputs.
 *
 * @param {unknown} rawValue
 * @returns {{ valid: boolean, value: number | null, error: string | null }}
 */
export function validateMinutesInput(rawValue) {
  let parsedNumber = null;

  if (typeof rawValue === 'number') {
    if (!Number.isFinite(rawValue) || !Number.isInteger(rawValue)) {
      return {
        valid: false,
        value: null,
        error: '分鐘數必須為 1 至 120 的十進位整數（不可為小數、NaN 或無限大）',
      };
    }
    parsedNumber = rawValue;
  } else if (typeof rawValue === 'string') {
    if (rawValue.trim() === '') {
      return { valid: false, value: null, error: '請輸入 1 至 120 之間的整數分鐘' };
    }
    if (!STRICT_DECIMAL_INT_REGEX.test(rawValue)) {
      return {
        valid: false,
        value: null,
        error: '分鐘數僅接受純十進位整數（不可含小數點、科學記號、十六進位或非數字字元）',
      };
    }
    parsedNumber = Number.parseInt(rawValue.trim(), 10);
    if (!Number.isSafeInteger(parsedNumber)) {
      return {
        valid: false,
        value: null,
        error: '時間設定必須介於 1 至 120 分鐘之間',
      };
    }
  } else {
    return {
      valid: false,
      value: null,
      error: '無效的輸入格式，請輸入 1 至 120 之間的整數分鐘',
    };
  }

  if (parsedNumber < DURATION_LIMITS.MIN || parsedNumber > DURATION_LIMITS.MAX) {
    return {
      valid: false,
      value: null,
      error: `時間設定必須介於 ${DURATION_LIMITS.MIN} 至 ${DURATION_LIMITS.MAX} 分鐘之間`,
    };
  }

  return { valid: true, value: parsedNumber, error: null };
}

/**
 * Normalizes initial durations object; falls back to defaults if invalid.
 *
 * @param {Partial<Record<string, unknown>>} [customDurations]
 * @returns {{ focus: number, shortBreak: number, longBreak: number }}
 */
export function normalizeInitialDurations(customDurations = {}) {
  const result = { ...DEFAULT_DURATIONS_MIN };
  if (!customDurations || typeof customDurations !== 'object' || Array.isArray(customDurations)) {
    return result;
  }

  for (const mode of Object.values(TIMER_MODES)) {
    if (Object.prototype.hasOwnProperty.call(customDurations, mode)) {
      const check = validateMinutesInput(customDurations[mode]);
      if (check.valid) {
        result[mode] = check.value;
      }
    }
  }
  return result;
}

/**
 * Validates that a timestamp is a finite positive number.
 *
 * @param {unknown} now
 * @returns {boolean}
 */
export function isValidTimestamp(now) {
  return typeof now === 'number' && Number.isFinite(now) && now > 0;
}

/**
 * Generates a unique session identifier for each timer round.
 *
 * @param {number} sequence
 * @param {number} now
 * @returns {string}
 */
export function createSessionId(sequence, now) {
  const safeSeq = Number.isInteger(sequence) && sequence > 0 ? sequence : 1;
  const safeNow = isValidTimestamp(now) ? Math.floor(now) : 0;
  return `g17-session-${safeSeq}-${safeNow}`;
}

/**
 * Clamps remaining milliseconds strictly within [0, totalDurationMs].
 *
 * @param {number} remainingMs
 * @param {number} totalDurationMs
 * @returns {number}
 */
export function clampRemainingMs(remainingMs, totalDurationMs) {
  const safeTotal = Math.max(0, Number.isFinite(totalDurationMs) ? totalDurationMs : 0);
  if (!Number.isFinite(remainingMs)) {
    return safeTotal;
  }
  return Math.min(safeTotal, Math.max(0, remainingMs));
}

/**
 * Creates the initial state for the G17 Focus Timer FSM.
 *
 * @param {Partial<Record<string, unknown>>} [customDurations]
 * @param {number} [now]
 */
export function createInitialTimerState(customDurations = {}, now = Date.now()) {
  const durationsMin = normalizeInitialDurations(customDurations);
  const mode = TIMER_MODES.FOCUS;
  const totalDurationMs = durationsMin[mode] * 60 * 1000;
  const sessionSequence = 1;

  return {
    mode,
    status: TIMER_STATUS.IDLE,
    durationsMin,
    totalDurationMs,
    remainingMs: totalDurationMs,
    endTimestamp: null,
    sessionSequence,
    sessionId: createSessionId(sessionSequence, now),
    completedFocusRounds: 0,
    totalFocusedMinutes: 0,
    lastCompletedSession: null,
    lastError: null,
  };
}

/**
 * Suggests the next mode after a mode finishes.
 * Focus -> Short Break (or Long Break every 4 completed focus rounds)
 * Break -> Focus
 *
 * @param {string} currentMode
 * @param {number} completedFocusRounds
 * @returns {string}
 */
export function getRecommendedNextMode(currentMode, completedFocusRounds) {
  if (currentMode === TIMER_MODES.FOCUS) {
    if (completedFocusRounds > 0 && completedFocusRounds % 4 === 0) {
      return TIMER_MODES.LONG_BREAK;
    }
    return TIMER_MODES.SHORT_BREAK;
  }
  return TIMER_MODES.FOCUS;
}

/**
 * Internal helper: settles a RUNNING timer against `now`.
 * - Enforces monotonic non-increasing `remainingMs` when system clock moves backward
 *   (both small jumps like -30s and large jumps), re-anchoring `endTimestamp` without
 *   inflating remaining countdown time.
 * - Preserves forward wall-clock progression so background tab wake-up past `endTimestamp`
 *   settles cleanly into COMPLETED.
 */
function syncRunningState(state, now) {
  if (state.status !== TIMER_STATUS.RUNNING) {
    return { state, justCompleted: false };
  }

  if (!isValidTimestamp(now) || !isValidTimestamp(state.endTimestamp)) {
    return {
      state: {
        ...state,
        lastError: 'INVALID_TIMESTAMP',
      },
      justCompleted: false,
    };
  }

  const rawRemaining = state.endTimestamp - now;
  const currentBoundedRemaining = clampRemainingMs(state.remainingMs, state.totalDurationMs);

  // Backward system clock jump guard (small or large):
  // If `now` moved backward, `endTimestamp - now` would exceed `currentBoundedRemaining`.
  // Never allow remainingMs to increase while RUNNING; re-anchor endTimestamp to `now + currentBoundedRemaining`.
  if (rawRemaining > currentBoundedRemaining) {
    return {
      state: {
        ...state,
        remainingMs: currentBoundedRemaining,
        endTimestamp: now + currentBoundedRemaining,
        lastError: 'CLOCK_ANOMALY_CORRECTED',
      },
      justCompleted: false,
    };
  }

  const clampedRemaining = clampRemainingMs(rawRemaining, state.totalDurationMs);

  // Natural completion check (atomic settlement)
  if (clampedRemaining === 0) {
    const isFocusRound = state.mode === TIMER_MODES.FOCUS;
    const finishedMinutes = Math.round(state.totalDurationMs / 60000);
    const nextCompletedRounds = isFocusRound
      ? state.completedFocusRounds + 1
      : state.completedFocusRounds;
    const nextFocusedMinutes = isFocusRound
      ? state.totalFocusedMinutes + finishedMinutes
      : state.totalFocusedMinutes;

    const completedRecord = {
      sessionId: state.sessionId,
      mode: state.mode,
      durationMinutes: finishedMinutes,
      completedAt: now,
    };

    return {
      state: {
        ...state,
        status: TIMER_STATUS.COMPLETED,
        remainingMs: 0,
        endTimestamp: null,
        completedFocusRounds: nextCompletedRounds,
        totalFocusedMinutes: nextFocusedMinutes,
        lastCompletedSession: completedRecord,
        lastError: null,
      },
      justCompleted: true,
    };
  }

  if (clampedRemaining === state.remainingMs && state.lastError === null) {
    return { state, justCompleted: false };
  }

  return {
    state: {
      ...state,
      remainingMs: clampedRemaining,
      lastError: null,
    },
    justCompleted: false,
  };
}

/**
 * Pure finite-state-machine reducer for G17 Focus Timer.
 *
 * @param {ReturnType<typeof createInitialTimerState>} state
 * @param {{ type: string, payload?: any }} action
 * @param {number} [now]
 * @returns {{ state: ReturnType<typeof createInitialTimerState>, justCompleted: boolean }}
 */
export function transitionTimerState(state, action, now = Date.now()) {
  if (!action || typeof action.type !== 'string') {
    return {
      state: { ...state, lastError: 'INVALID_ACTION' },
      justCompleted: false,
    };
  }

  switch (action.type) {
    case TIMER_ACTIONS.START: {
      if (state.status !== TIMER_STATUS.IDLE) {
        return { state, justCompleted: false };
      }
      if (!isValidTimestamp(now)) {
        return {
          state: { ...state, lastError: 'INVALID_TIMESTAMP' },
          justCompleted: false,
        };
      }
      const durationMs = clampRemainingMs(state.remainingMs, state.totalDurationMs);
      if (durationMs <= 0) {
        return { state, justCompleted: false };
      }
      return {
        state: {
          ...state,
          status: TIMER_STATUS.RUNNING,
          remainingMs: durationMs,
          endTimestamp: now + durationMs,
          lastError: null,
        },
        justCompleted: false,
      };
    }

    case TIMER_ACTIONS.TICK: {
      if (state.status !== TIMER_STATUS.RUNNING) {
        return { state, justCompleted: false };
      }
      return syncRunningState(state, now);
    }

    case TIMER_ACTIONS.PAUSE: {
      if (state.status !== TIMER_STATUS.RUNNING) {
        return { state, justCompleted: false };
      }
      // Sync actual remaining time first; if already reached 0, prioritize completion settlement
      const synced = syncRunningState(state, now);
      if (synced.justCompleted || synced.state.status === TIMER_STATUS.COMPLETED) {
        return synced;
      }
      if (synced.state.lastError === 'INVALID_TIMESTAMP') {
        return synced;
      }
      return {
        state: {
          ...synced.state,
          status: TIMER_STATUS.PAUSED,
          endTimestamp: null,
          lastError: null,
        },
        justCompleted: false,
      };
    }

    case TIMER_ACTIONS.RESUME: {
      if (state.status !== TIMER_STATUS.PAUSED) {
        return { state, justCompleted: false };
      }
      if (!isValidTimestamp(now)) {
        return {
          state: { ...state, lastError: 'INVALID_TIMESTAMP' },
          justCompleted: false,
        };
      }
      const remaining = clampRemainingMs(state.remainingMs, state.totalDurationMs);
      if (remaining <= 0) {
        return { state, justCompleted: false };
      }
      return {
        state: {
          ...state,
          status: TIMER_STATUS.RUNNING,
          remainingMs: remaining,
          endTimestamp: now + remaining,
          lastError: null,
        },
        justCompleted: false,
      };
    }

    case TIMER_ACTIONS.RESET: {
      if (state.status === TIMER_STATUS.IDLE) {
        return { state, justCompleted: false };
      }
      // If RUNNING, sync first; if already naturally completed at `now`, settle completion instead of discarding
      if (state.status === TIMER_STATUS.RUNNING) {
        const synced = syncRunningState(state, now);
        if (synced.justCompleted || synced.state.status === TIMER_STATUS.COMPLETED) {
          return synced;
        }
      }

      const nextSeq = state.sessionSequence + 1;
      const resetDurationMs = state.durationsMin[state.mode] * 60 * 1000;
      return {
        state: {
          ...state,
          status: TIMER_STATUS.IDLE,
          totalDurationMs: resetDurationMs,
          remainingMs: resetDurationMs,
          endTimestamp: null,
          sessionSequence: nextSeq,
          sessionId: createSessionId(nextSeq, now),
          lastError: null,
        },
        justCompleted: false,
      };
    }

    case TIMER_ACTIONS.SWITCH_MODE: {
      // Strictly forbidden while RUNNING
      if (state.status === TIMER_STATUS.RUNNING) {
        return {
          state: { ...state, lastError: 'CANNOT_SWITCH_WHILE_RUNNING' },
          justCompleted: false,
        };
      }
      const targetMode = action.payload?.mode;
      if (!VALID_MODES.has(targetMode)) {
        return {
          state: { ...state, lastError: 'INVALID_MODE' },
          justCompleted: false,
        };
      }
      // If already IDLE on the same mode with full remaining time, no-op
      const targetDurationMs = state.durationsMin[targetMode] * 60 * 1000;
      if (
        state.mode === targetMode &&
        state.status === TIMER_STATUS.IDLE &&
        state.remainingMs === targetDurationMs
      ) {
        return { state, justCompleted: false };
      }

      const nextSeq = state.sessionSequence + 1;
      return {
        state: {
          ...state,
          mode: targetMode,
          status: TIMER_STATUS.IDLE,
          totalDurationMs: targetDurationMs,
          remainingMs: targetDurationMs,
          endTimestamp: null,
          sessionSequence: nextSeq,
          sessionId: createSessionId(nextSeq, now),
          lastError: null,
        },
        justCompleted: false,
      };
    }

    case TIMER_ACTIONS.UPDATE_DURATIONS: {
      // Strictly forbidden while RUNNING
      if (state.status === TIMER_STATUS.RUNNING) {
        return {
          state: { ...state, lastError: 'CANNOT_EDIT_WHILE_RUNNING' },
          justCompleted: false,
        };
      }

      const incoming = action.payload?.durations;
      if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
        return {
          state: { ...state, lastError: 'INVALID_DURATION_PAYLOAD' },
          justCompleted: false,
        };
      }

      const nextDurations = { ...state.durationsMin };
      for (const mode of Object.values(TIMER_MODES)) {
        if (Object.prototype.hasOwnProperty.call(incoming, mode)) {
          const check = validateMinutesInput(incoming[mode]);
          if (!check.valid) {
            return {
              state: { ...state, lastError: 'INVALID_DURATION_VALUE' },
              justCompleted: false,
            };
          }
          nextDurations[mode] = check.value;
        }
      }

      const nextTotalMs = nextDurations[state.mode] * 60 * 1000;
      const nextSeq = state.sessionSequence + 1;

      return {
        state: {
          ...state,
          status: TIMER_STATUS.IDLE,
          durationsMin: nextDurations,
          totalDurationMs: nextTotalMs,
          remainingMs: nextTotalMs,
          endTimestamp: null,
          sessionSequence: nextSeq,
          sessionId: createSessionId(nextSeq, now),
          lastError: null,
        },
        justCompleted: false,
      };
    }

    case TIMER_ACTIONS.START_NEXT: {
      // Explicit user-triggered transition from COMPLETED into the next round
      if (state.status !== TIMER_STATUS.COMPLETED) {
        return {
          state: { ...state, lastError: 'START_NEXT_REQUIRES_COMPLETED' },
          justCompleted: false,
        };
      }
      if (!isValidTimestamp(now)) {
        return {
          state: { ...state, lastError: 'INVALID_TIMESTAMP' },
          justCompleted: false,
        };
      }

      const requestedMode = action.payload?.nextMode;
      const nextMode = VALID_MODES.has(requestedMode)
        ? requestedMode
        : getRecommendedNextMode(state.mode, state.completedFocusRounds);

      const nextTotalMs = state.durationsMin[nextMode] * 60 * 1000;
      const nextSeq = state.sessionSequence + 1;

      return {
        state: {
          ...state,
          mode: nextMode,
          status: TIMER_STATUS.RUNNING,
          totalDurationMs: nextTotalMs,
          remainingMs: nextTotalMs,
          endTimestamp: now + nextTotalMs,
          sessionSequence: nextSeq,
          sessionId: createSessionId(nextSeq, now),
          lastError: null,
        },
        justCompleted: false,
      };
    }

    default: {
      return {
        state: { ...state, lastError: `UNKNOWN_ACTION:${action.type}` },
        justCompleted: false,
      };
    }
  }
}

/**
 * Checks whether resetting, switching mode, or editing durations would discard
 * active progress (either RUNNING or PAUSED with elapsed time) and therefore
 * requires explicit user confirmation.
 *
 * @param {ReturnType<typeof createInitialTimerState>} state
 * @returns {boolean}
 */
export function requiresProgressDiscardConfirmation(state) {
  if (!state) {
    return false;
  }
  if (state.status === TIMER_STATUS.RUNNING) {
    return true;
  }
  if (state.status === TIMER_STATUS.PAUSED) {
    return state.remainingMs < state.totalDurationMs;
  }
  return false;
}

/**
 * Formats remaining milliseconds into MM:SS using ceiling rounding so 00:01
 * completes a full second before displaying 00:00.
 *
 * @param {number} remainingMs
 * @returns {{ totalSeconds: number, minutes: string, seconds: string, text: string }}
 */
export function formatCountdown(remainingMs) {
  const safeMs = Math.max(0, Number.isFinite(remainingMs) ? remainingMs : 0);
  const totalSeconds = Math.ceil(safeMs / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const minutes = String(mins).padStart(2, '0');
  const seconds = String(secs).padStart(2, '0');

  return {
    totalSeconds,
    minutes,
    seconds,
    text: `${minutes}:${seconds}`,
  };
}

/**
 * Formats total focused minutes into a clean Chinese duration label.
 *
 * @param {number} totalMinutes
 * @returns {string}
 */
export function formatAccumulatedMinutes(totalMinutes) {
  const safeMins = Math.max(0, Math.floor(Number.isFinite(totalMinutes) ? totalMinutes : 0));
  if (safeMins < 60) {
    return `${safeMins} 分鐘`;
  }
  const hours = Math.floor(safeMins / 60);
  const mins = safeMins % 60;
  return mins === 0 ? `${hours} 小時` : `${hours} 小時 ${mins} 分鐘`;
}

/**
 * Calculates remaining progress ratio within [0, 1] for the circular SVG ring.
 *
 * @param {number} remainingMs
 * @param {number} totalDurationMs
 * @returns {number}
 */
export function calculateProgressRatio(remainingMs, totalDurationMs) {
  if (!Number.isFinite(totalDurationMs) || totalDurationMs <= 0) {
    return 0;
  }
  const clamped = clampRemainingMs(remainingMs, totalDurationMs);
  return clamped / totalDurationMs;
}
