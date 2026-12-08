// TEST_ONLY: pure press-state reference; thresholds are calibration candidates.
import { MORSE, decode, unitSeconds } from './morseCore.mjs';
const patterns = Object.values(MORSE);
const EPS = 1e-9;
export function classifyPress(elapsedMs, wpm = 12) {
  const unitMs = unitSeconds(wpm) * 1000;
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return 'invalid-time';
  const units = elapsedMs / unitMs;
  if (units < 0.25 - EPS) return 'too-short';
  if (units > 5 + EPS) return 'too-long';
  if (units >= 1.75 - EPS && units <= 2.25 + EPS) return 'ambiguous';
  return units < 1.75 ? '.' : '-';
}
function validIdentity(e) {
  return !!e && ((e.source === 'pointer' && Number.isSafeInteger(e.id) && e.id >= 0) ||
    (e.source === 'keyboard' && e.id === 'Space'));
}
export function createKeyer({ wpm = 12 } = {}) {
  unitSeconds(wpm);
  let code = '', active = null;
  const matches = e => active && validIdentity(e) && active.source === e.source && active.id === e.id;
  function append(signal) {
    if (active) return 'busy';
    if (signal !== '.' && signal !== '-') return 'invalid-signal';
    const next = code + signal;
    if (!patterns.some(pattern => pattern.startsWith(next))) return 'invalid-path';
    code = next;
    return signal;
  }
  return {
    down(e) {
      if (!validIdentity(e) || !Number.isFinite(e.at) || e.at < 0) return 'invalid-event';
      if ((e.source === 'keyboard' && e.repeat) || (e.source === 'pointer' && e.primary === false)) return 'ignored';
      if (active) return 'busy';
      active = { source: e.source, id: e.id, at: e.at };
      return 'started';
    },
    up(e) {
      if (!matches(e)) return 'ignored';
      const startedAt = active.at;
      active = null;
      if (!Number.isFinite(e.at) || e.at < 0) return 'invalid-time';
      const elapsed = e.at - startedAt;
      const signal = classifyPress(elapsed, wpm);
      return signal === '.' || signal === '-' ? append(signal) : signal;
    },
    cancel(e) {
      if (!active || (e !== undefined && !matches(e))) return 'ignored';
      active = null;
      return 'cancelled';
    },
    setSpeed(next) {
      unitSeconds(next);
      if (next !== wpm) { active = null; wpm = next; }
    },
    append,
    undo() {
      if (active) return 'busy';
      code = code.slice(0, -1);
      return code;
    },
    clear() { active = null; code = ''; },
    view() { return { code, letter: patterns.includes(code) ? decode(code) : null, pressed: active !== null, wpm }; }
  };
}
