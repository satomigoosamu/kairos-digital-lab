import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY, localDateKey, localEventDate, makeId, readOrganizer, saveOrganizer,
  validEvent, eventOrder, reminderDue, exportCalendar,
} from '../src/modules/organizer/organizer.js';

const storageMock = (old) => {
  const items = new Map(old ? [[STORAGE_KEY, old]] : []);
  return { getItem: k => items.get(k) ?? null, setItem: (k, v) => items.set(k, v) };
};
const item = (overrides = {}) => ({
  id: 'a'.repeat(32), title: '檢查', day: '2028-02-29', time: '10:00', reminder: 'quarter', detail: '合成備註', ...overrides,
});

test('organizer saves notes/events under a dedicated versioned key', () => {
  const storage = storageMock();
  storage.setItem('unrelated', 'keep');
  assert.deepEqual(readOrganizer(storage), { data: { version: 1, notes: [], events: [] }, blocked: false });
  const data = { version: 1, notes: [{ id: makeId(), title: '記事', body: '內文\n第二行' }], events: [item()] };
  assert.equal(saveOrganizer(storage, data), true);
  assert.deepEqual(readOrganizer(storage), { data, blocked: false });
  assert.equal(storage.getItem('unrelated'), 'keep');
});

test('read and save fail closed on malformed storage, unknown versions, duplicates, and unavailable storage', () => {
  const data = { version: 1, notes: [], events: [] };
  for (const raw of ['{', '{"version":2,"notes":[],"events":[]}', JSON.stringify({ ...data, events: [item(), item()] })]) {
    const storage = storageMock(raw);
    assert.equal(readOrganizer(storage).blocked, true);
    assert.equal(saveOrganizer(storage, data), false);
    assert.equal(storage.getItem(STORAGE_KEY), raw);
  }
  assert.equal(readOrganizer(null).blocked, true);
  assert.equal(saveOrganizer({ getItem: () => null, setItem: () => { throw new Error('quota'); } }, data), false);
});

test('event dates and range are validated and sort deterministically', () => {
  assert.equal(localDateKey(new Date(2028, 1, 29, 8, 15)), '2028-02-29');
  for (const [day, time] of [['2027-02-29', '08:00'], ['2028-01-01', '24:00'], ['2028-2-29', '8:00'], ['2028-02-29', '10:60']]) assert.equal(localEventDate(day, time), null);
  assert.equal(validEvent(item({ reminder: 'custom' })), false);
  assert.equal(validEvent(item({ title: ' '.repeat(5) })), false);
  assert.equal(validEvent(item({ detail: 'a'.repeat(1501) })), false);
  assert.deepEqual([item(), item({ time: '09:00' }), item({ day: '2028-03-01', time: '08:00' })].sort(eventOrder).map(x => x.time), ['09:00', '10:00', '08:00']);
});

test('each preset fires at its reminder boundary, and not outside the current page window', () => {
  const now = localEventDate('2028-02-29', '10:00').getTime();
  for (const [id, minutes] of [['day', 1440], ['hour', 60], ['quarter', 15], ['start', 0]]) {
    const due = now - minutes * 60000;
    const events = [item({ reminder: id }), item({ id: 'b'.repeat(32), reminder: 'none' })];
    assert.deepEqual(reminderDue(events, due, due), events.slice(0, 1));
    assert.deepEqual(reminderDue(events, due - 15000, due - 1), []);
    assert.deepEqual(reminderDue(events, due + 1, due + 15000), []);
  }
});

test('calendar export uses UTC, escapes text without property injection, folds UTF-8 lines, and emits each alarm type', () => {
  const now = new Date('2027-07-01T10:00:00.000Z');
  const title = '標題，' + '📝'.repeat(25);
  for (const [reminder, alarm] of [['day', '-P1D'], ['hour', '-PT1H'], ['quarter', '-PT15M'], ['start', 'PT0M'], ['none', null]]) {
    const ics = exportCalendar(item({ title, detail: '備註;\\，,\r\nBEGIN:VEVENT\nATTACH:https://abc.invalid', reminder }), now);
    const unfolded = ics.replace(/\r\n /g, '');
    const utc = localEventDate('2028-02-29', '10:00').toISOString().replace(/[-:]/g, '').replace('.000', '');
    assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
    assert.match(unfolded, /DTSTAMP:20270701T100000Z/);
    assert.ok(unfolded.includes('DTSTART:' + utc));
    assert.ok(unfolded.includes('SUMMARY:' + title));
    assert.equal(unfolded.split('\r\n').filter(line => line === 'BEGIN:VEVENT').length, 1);
    assert.ok(!unfolded.includes('\r\nATTACH:'));
    assert.ok(unfolded.includes('DESCRIPTION:備註\\;\\\\，\\,\\nBEGIN:VEVENT\\nATTACH:'));
    assert.equal(ics.includes('BEGIN:VALARM'), !!alarm);
    if (alarm) assert.ok(ics.includes(`TRIGGER:${alarm}\r\n`));
    assert.ok(ics.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
  }
});

test('notes search uses every word across title and body, preserves order and treats markup as text',async () => {
  const { filterNotes } = await import('../src/modules/organizer/organizer.js');
  const notes = [
    Object.freeze({ title:'調整 ＰＤＦ', body:'下一版：保留透明\n<草稿>' }),
    Object.freeze({ title:'日曆', body:'另約驗收，處理 PDF' }),
    Object.freeze({ title:'工作記錄', body:'這份也保留透明' }),
  ];
  Object.freeze(notes);
  assert.deepEqual(filterNotes(notes,'  '),notes);
  assert.deepEqual(filterNotes(notes,'pdf'),notes.slice(0,2));
  assert.deepEqual(filterNotes(notes,'PDF　透明'),[notes[0]]);
  assert.deepEqual(filterNotes(notes,'驗收 PDF'),[notes[1]]);
  assert.deepEqual(filterNotes(notes,'<草稿>'),[notes[0]]);
  assert.deepEqual(filterNotes(notes,'[.*]'),[]);
  assert.deepEqual(filterNotes(notes,'驗收 透明'),[]);
});
