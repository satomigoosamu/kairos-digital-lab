export const STORAGE_KEY = 'kdl.organizer.v1';
export const ORGANIZER_CHANGED_EVENT = 'kdl:organizer-changed';
export const REMINDERS = Object.freeze([
  { id: 'none', label: '不提醒', minutes: null },
  { id: 'day', label: '1 天前', minutes: 1440 },
  { id: 'hour', label: '1 小時前', minutes: 60 },
  { id: 'quarter', label: '15 分鐘前', minutes: 15 },
  { id: 'start', label: '準時提醒', minutes: 0 },
]);
export const LIMITS = Object.freeze({ notes: 80, events: 150, title: 100, body: 8000, detail: 1500 });
const idPattern = /^[a-f0-9]{32}$/;
const initial = () => ({ version: 1, notes: [], events: [] });
const required = (value, max) => typeof value === 'string' && value.length <= max && value.trim().length > 0;
const optional = (value, max) => typeof value === 'string' && value.length <= max;

export function localDateKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function localEventDate(day, time) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      typeof time !== 'string' || !/^\d{2}:\d{2}$/.test(time) || Number(day.slice(0, 4)) < 1900) return null;
  const date = new Date(`${day}T${time}:00`);
  const localTime = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return localDateKey(date) === day && localTime === time ? date : null;
}

export function makeId() {
  return Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function validNote(note) {
  return !!note && idPattern.test(note.id) && required(note.title, LIMITS.title) && optional(note.body, LIMITS.body);
}

export function validEvent(event) {
  return !!event && idPattern.test(event.id) && required(event.title, LIMITS.title) && optional(event.detail, LIMITS.detail) &&
    !!localEventDate(event.day, event.time) && REMINDERS.some(reminder => reminder.id === event.reminder);
}

const validList = (list, limit, validate) => Array.isArray(list) && list.length <= limit && list.every(validate) &&
  new Set(list.map(item => item.id)).size === list.length;
function validData(data) {
  return data?.version === 1 && validList(data.notes, LIMITS.notes, validNote) && validList(data.events, LIMITS.events, validEvent);
}

export function readOrganizer(storage) {
  try {
    if (!storage) throw new Error();
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return { data: initial(), blocked: false };
    const data = JSON.parse(raw);
    if (validData(data)) return { data, blocked: false };
  } catch { /* A failed read must not lead to overwriting existing data. */ }
  return { data: initial(), blocked: true };
}

export function saveOrganizer(storage, data) {
  try {
    if (readOrganizer(storage).blocked || !validData(data)) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch { return false; }
}

export function eventOrder(a, b) {
  return a.day.localeCompare(b.day) || a.time.localeCompare(b.time) || a.id.localeCompare(b.id);
}

export function reminderDue(events, afterMs, throughMs) {
  return events.filter(event => {
    if (!validEvent(event)) return false;
    const minutes = REMINDERS.find(reminder => reminder.id === event.reminder).minutes;
    if (minutes === null) return false;
    const dueAt = localEventDate(event.day, event.time).getTime() - minutes * 60000;
    return dueAt >= afterMs && dueAt <= throughMs;
  }).sort(eventOrder);
}

const escapeText = value => value.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
  .replace(/\\/g, '\\\\').replace(/\r\n|[\r\n\u2028\u2029]/g, '\\n').replace(/[,;]/g, '\\$&');
const stamp = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const encoder = new TextEncoder();
function fold(line) {
  const chunks = [];
  let part = '', bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) { chunks.push(part); part = ' '; bytes = 1; }
    part += char;
    bytes += size;
  }
  chunks.push(part);
  return chunks.join('\r\n');
}

export function exportCalendar(event, now = new Date()) {
  if (!validEvent(event)) throw new Error('行程資料不完整。');
  const minutes = REMINDERS.find(reminder => reminder.id === event.reminder).minutes;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kairos Digital Lab//Organizer//ZH-TW',
    'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${event.id}@kdl.local`, `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(localEventDate(event.day, event.time))}`,
    `SUMMARY:${escapeText(event.title)}`,
  ];
  if (event.detail) lines.push(`DESCRIPTION:${escapeText(event.detail)}`);
  if (minutes !== null) {
    const alarm = minutes === 1440 ? '-P1D' : minutes === 60 ? '-PT1H' : minutes === 15 ? '-PT15M' : 'PT0M';
    lines.push('BEGIN:VALARM', `TRIGGER:${alarm}`, 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(event.title)}`, 'END:VALARM');
  }
  return [...lines, 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

const normalizeNoteSearch = value => value.normalize('NFKC').toLowerCase();
export function filterNotes(notes, query) {
  const terms = normalizeNoteSearch(query).trim().split(/\s+/u).filter(Boolean);
  if (!terms.length) return notes;
  return notes.filter(({ title, body }) => {
    const text = normalizeNoteSearch(title + '\n' + body);
    return terms.every(term => text.includes(term));
  });
}
