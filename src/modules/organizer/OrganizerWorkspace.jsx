import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import './organizer.css';
import {
  LIMITS, REMINDERS, ORGANIZER_CHANGED_EVENT, eventOrder, exportCalendar, filterNotes, localDateKey, localEventDate, makeId,
  readOrganizer, reminderDue, saveOrganizer, validEvent, validNote,
} from './organizer.js';

const pane = 'min-w-0 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-obsidian-surface sm:p-5';
const muted = 'text-sm text-slateink dark:text-zinc-400';
const button = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:border-zinc-700';
const primary = button + ' border-transparent bg-charcoal text-white dark:bg-gold dark:text-charcoal';
const inputBase = 'mt-1 min-h-11 w-full min-w-0 rounded-lg border border-zinc-300 px-3 py-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:border-zinc-700';
const input = inputBase+' bg-transparent';
function ReminderSelect({ label, value, onChange }) {
  return <label className="block text-sm">{label}
    <span className="relative block">
      <select aria-label={label} className={inputBase+' appearance-none bg-paper pr-9 text-charcoal [color-scheme:light] dark:bg-obsidian dark:text-zinc-100 dark:[color-scheme:dark]'} value={value} onChange={onChange}>
        {REMINDERS.map(reminder => <option key={reminder.id} value={reminder.id}>{reminder.label}</option>)}
      </select>
      <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"/>
    </span>
  </label>;
}
const dateInput = input+' organizer-native-date';
const cleanup = (value) => value.trim();
function agendaDateLabel(day, includeYear) {
  const date = localEventDate(day, '12:00');
  if (!date) return day;
  return `${includeYear ? `${date.getFullYear()} 年 ` : ''}${date.getMonth()+1} 月 ${date.getDate()} 日 週${'日一二三四五六'[date.getDay()]}`;
}
const emptyNote = () => ({ title: '', body: '' });
const emptyEvent = (reminder='none', day=localDateKey()) => ({ title: '', day, time: '09:00', reminder, detail: '' });
const defaultKey = 'kdl.organizer.defaultReminder.v1';
const storage = () => { try { return window.localStorage; } catch { return null; } };

export default function OrganizerWorkspace({ onBack, directView, initialCalendar = false, initialNotes = false, calendarRequest = 0, notesRequest = 0 }) {
  const uid = useId();
  const [initial] = useState(() => readOrganizer(storage()));
  const [data, setData] = useState(initial.data);
  const [blocked, setBlocked] = useState(initial.blocked);
  const [mode, setMode] = useState(directView ?? (initialCalendar ? 'calendar' : 'notes'));
  const quickCalendarTab = useRef(null);
  const quickNotesTab = useRef(null);
  const previousCalendarRequest = useRef(calendarRequest);
  const previousNotesRequest = useRef(notesRequest);
  useEffect(() => {
    if (directView) {
      setMode(directView);
      setConfirm(null);
      setMessage('');
      (directView === 'calendar' ? quickCalendarTab : quickNotesTab).current?.focus();
    } else if (initialCalendar) quickCalendarTab.current?.focus();
    else if (initialNotes) quickNotesTab.current?.focus();
  }, [directView, initialCalendar, initialNotes]);
  useEffect(() => {
    if (previousCalendarRequest.current === calendarRequest) return;
    previousCalendarRequest.current = calendarRequest;
    setMode('calendar');
    // The quick rail is a Today shortcut; don't replace an in-progress event draft.
    const now = new Date();
    const day = localDateKey(now);
    setToday(day);
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setDayFilter(day);
    setConfirm(null);
    quickCalendarTab.current?.focus();
  }, [calendarRequest]);
  useEffect(() => {
    if (previousNotesRequest.current === notesRequest) return;
    previousNotesRequest.current = notesRequest;
    setMode('notes');
    setConfirm(null);
    quickNotesTab.current?.focus();
  }, [notesRequest]);
  const [note, setNote] = useState(emptyNote);
  const [noteEditorOpen, setNoteEditorOpen] = useState(() => !initial.data.notes.length);
  const focusNoteEditor = useRef(false);
  const [noteQuery, setNoteQuery] = useState('');
  const searchNotesInput = useRef(null);
  const visibleNotes = filterNotes(data.notes, noteQuery);
  const searchingNotes = noteQuery.trim() !== '';
  function changeNoteQuery(value) {
    setNoteQuery(value);
    setConfirm(null);
  }
  const [defaultReminder,setDefaultReminder] = useState(() => {
    try { const value=storage()?.getItem(defaultKey); return REMINDERS.some(r=>r.id===value)?value:'none'; } catch { return 'none'; }
  });
  const [event,setEvent] = useState(()=>emptyEvent(defaultReminder));
  const [eventEditorOpen,setEventEditorOpen] = useState(false);
  const [eventDraftChanged,setEventDraftChanged] = useState(false);
  const focusEventEditor = useRef(false);
  const [today,setToday] = useState(() => localDateKey());
  const [month,setMonth] = useState(()=>{const now=new Date();return new Date(now.getFullYear(),now.getMonth(),1);});
  function moveMonth(step) {
    const next = new Date(month.getFullYear(), month.getMonth() + step, 1);
    if (next.getFullYear() < 1900 || next.getFullYear() > 9999) return;
    showAgenda('month');
    setMonth(next);
  }
  const dates=Array.from({length:new Date(month.getFullYear(),month.getMonth()+1,0).getDate()},(_,i)=>localDateKey(new Date(month.getFullYear(),month.getMonth(),i+1)));
  function updateDefault(value){
    if(!REMINDERS.some(r=>r.id===value))return;
    setDefaultReminder(value);setEvent(current=>current.id?current:{...current,reminder:value});
    try{const target=storage();if(!target)throw Error();target.setItem(defaultKey,value);setMessage('已更新新行程預設提醒。');}
    catch{setMessage('本頁已更新預設提醒，瀏覽器未能儲存設定。');}
  }
  const [dayFilter, setDayFilter] = useState(() => initialCalendar ? localDateKey() : '');
  const [agendaScope, setAgendaScope] = useState('month');
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const shown = useRef(new Set());
  const titleInput = useRef(null);
  const listHeading = useRef(null);
  const cancelDeleteButton = useRef(null);
  const deleteButtons = useRef(new Map());
  const returnFocus = useRef(null);

  function openNoteEditor() {
    if (noteEditorOpen) titleInput.current?.focus();
    else {
      focusNoteEditor.current = true;
      setNoteEditorOpen(true);
    }
  }
  useLayoutEffect(() => {
    if (mode !== 'notes' || !noteEditorOpen || !focusNoteEditor.current) return;
    focusNoteEditor.current = false;
    titleInput.current?.focus();
  }, [mode, noteEditorOpen]);

  function newEventDay() {
    return localEventDate(dayFilter, '12:00') ? dayFilter : localDateKey();
  }
  function changeEvent(patch) {
    setEventDraftChanged(true);
    setEvent(current => ({ ...current, ...patch }));
  }
  function resetEvent(day = newEventDay()) {
    setEventDraftChanged(false);
    setEvent(emptyEvent(defaultReminder, day));
  }
  function openEventEditor(useSelectedDay = false) {
    if (useSelectedDay && !event.id && !eventDraftChanged) resetEvent();
    if (eventEditorOpen) titleInput.current?.focus();
    else {
      focusEventEditor.current = true;
      setEventEditorOpen(true);
    }
  }
  useLayoutEffect(() => {
    if (mode !== 'calendar' || !eventEditorOpen || !focusEventEditor.current) return;
    focusEventEditor.current = false;
    titleInput.current?.focus();
  }, [mode, eventEditorOpen]);

  useLayoutEffect(() => {
    if (confirm && !blocked) {
      cancelDeleteButton.current?.focus();
      return;
    }
    if (returnFocus.current || (confirm && blocked)) {
      const trigger = deleteButtons.current.get(returnFocus.current?.trigger);
      (trigger ?? listHeading.current)?.focus();
      returnFocus.current = null;
    }
  }, [blocked, confirm]);

  useEffect(() => {
    function check() {
      const now = Date.now();
      setToday(localDateKey(new Date(now)));
      const upcoming = reminderDue(data.events, now - 15 * 60000, now).filter(item => {
        const token = [item.id, item.day, item.time, item.reminder].join('/');
        if (shown.current.has(token)) return false;
        shown.current.add(token);
        return true;
      });
      if (upcoming.length) setAlerts(previous => [...previous, ...upcoming].slice(-10));
    }
    check();
    const timer = window.setInterval(check, 15_000);
    document.addEventListener('visibilitychange', check);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, [data.events]);

  const ordered = [...data.events].sort(eventOrder);
  const eventsByDay = new Map();
  for (const item of ordered) {
    const list = eventsByDay.get(item.day) ?? [];
    list.push(item);
    eventsByDay.set(item.day, list);
  }
  const monthKey = localDateKey(month).slice(0, 7);
  const monthLabel = `${month.getFullYear()} 年 ${month.getMonth()+1} 月`;
  const events = dayFilter
    ? eventsByDay.get(dayFilter) ?? []
    : agendaScope === 'month' ? ordered.filter(item => item.day.startsWith(monthKey + '-')) : ordered;
  const agendaLabel = dayFilter || (agendaScope === 'month' ? monthLabel : '所有日期');
  const agendaGroups = new Map();
  for (const item of events) {
    if (!agendaGroups.has(item.day)) agendaGroups.set(item.day, []);
    agendaGroups.get(item.day).push(item);
  }

  function persist(change, success) {
    const target = storage();
    const current = readOrganizer(target);
    if (current.blocked) {
      setBlocked(true);
      setMessage('無法讀取本機資料，沒有覆寫原本的內容。');
      return false;
    }
    const next = change(current.data);
    if (!saveOrganizer(target, next)) {
      setMessage('沒有儲存成功，請確認瀏覽器空間。原有資料不會變更。');
      return false;
    }
    setData(next);
    window.dispatchEvent(new Event(ORGANIZER_CHANGED_EVENT));
    setMessage(success);
    return true;
  }

  function submitNote(e) {
    e.preventDefault();
    const item = { ...note, id: note.id ?? makeId(), title: cleanup(note.title), body: note.body };
    if (!validNote(item)) { setMessage('請輸入記事標題。'); return; }
    if (!note.id && data.notes.length >= LIMITS.notes) { setMessage('記事已達上限，請先刪除不需要的記事。'); return; }
    const matchesSearch = !searchingNotes || filterNotes([item], noteQuery).length > 0;
    if (persist(current => ({ ...current, notes: current.notes.some(n => n.id === item.id)
      ? current.notes.map(n => n.id === item.id ? item : n) : [item, ...current.notes] }), matchesSearch ? '記事已儲存。' : '已儲存。清除搜尋可看到這則記事。')) {
      setNote(emptyNote());
    }
  }

  function submitEvent(e) {
    e.preventDefault();
    const item = { ...event, id: event.id ?? makeId(), title: cleanup(event.title), detail: event.detail };
    if (!validEvent(item) || !localEventDate(item.day, item.time)) { setMessage('請確認行程名稱、日期與時間。'); return; }
    if (!event.id && data.events.length >= LIMITS.events) { setMessage('行程已達上限，請先刪除不需要的行程。'); return; }
    if (persist(current => ({ ...current, events: current.events.some(n => n.id === item.id)
      ? current.events.map(n => n.id === item.id ? item : n) : [item, ...current.events] }), '行程已儲存。')) {
      resetEvent(item.day);
      if (dayFilter && dayFilter !== item.day) filterDay(item.day);
      else if (!dayFilter && agendaScope === 'month') {
        const date = localEventDate(item.day, '12:00');
        if (date) showMonthOf(date);
      }
    }
  }

  function edit(item) {
    setMessage('');
    if (mode === 'notes') {
      setNote({ ...item });
      openNoteEditor();
    } else {
      setEventDraftChanged(false);
      setEvent({ ...item });
      openEventEditor();
    }
  }

  function filterDay(day) {
    setConfirm(null);
    const date = localEventDate(day, '12:00');
    setDayFilter(date ? day : '');
    if (date) showMonthOf(date);
  }
  function showMonthOf(date) {
    setMonth(current => current.getFullYear() === date.getFullYear() && current.getMonth() === date.getMonth()
      ? current : new Date(date.getFullYear(), date.getMonth(), 1));
  }
  function showAgenda(scope, focusList = false) {
    setAgendaScope(scope);
    filterDay('');
    if (focusList) listHeading.current?.focus();
  }

  function goToToday() {
    const now = new Date();
    const day = localDateKey(now);
    setToday(day);
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    filterDay(day);
    listHeading.current?.focus();
  }

  function cancelDeletion() {
    returnFocus.current = { trigger: confirm.trigger };
    setConfirm(null);
  }

  function remove(kind, item) {
    if (persist(current => ({ ...current, [kind]: current[kind].filter(entry => entry.id !== item.id) }),
      kind === 'notes' ? '記事已刪除。' : '行程已刪除。')) {
      if (kind === 'notes' && item.id === note.id) setNote(emptyNote());
      if (kind === 'events' && item.id === event.id) resetEvent();
      setAlerts(previous => previous.filter(entry => entry.id !== item.id));
      returnFocus.current = { trigger: null };
      setConfirm(null);
    }
  }

  function download(item) {
    let url;
    try {
      const ics = exportCalendar(item);
      url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `KDL-${item.day}.ics`;
      document.body.appendChild(link);
      try { link.click(); } finally { link.remove(); }
      setMessage('已準備行事曆檔，請用你的行事曆 App 匯入。');
    } catch { setMessage('無法匯出行程，請重試。'); }
    finally { if (url) window.setTimeout(() => URL.revokeObjectURL(url), 3000); }
  }

  function actions(kind, item) {
    const trigger = `${kind}:${item.id}`;
    const confirming = confirm?.trigger === trigger;
    return <div className="mt-3 flex flex-wrap gap-2" role={confirming ? 'group' : undefined}
      aria-label={confirming ? `刪除 ${item.title}？` : undefined}>
      {kind === 'events' && <button type="button" className={button} onClick={() => download(item)} aria-label={`匯出 ${item.title} 的行事曆檔`}>匯出 .ics</button>}
      {!blocked && (confirming ? <>
        <button ref={cancelDeleteButton} type="button" className={button} onClick={cancelDeletion}>取消</button>
        <button type="button" className={button + ' text-red-700 dark:text-red-300'} onClick={() => remove(kind, item)}>確認刪除</button>
      </> : <>
        <button type="button" className={button} onClick={() => edit(item)} aria-label={`編輯 ${item.title}`}>編輯</button>
        <button type="button" className={button} ref={element => {
          if (element) deleteButtons.current.set(trigger, element);
          else deleteButtons.current.delete(trigger);
        }} onClick={() => setConfirm({ trigger })} aria-label={`刪除 ${item.title}`}>刪除</button>
      </>)}
    </div>;
  }

  return <section aria-labelledby={`${uid}-title`} className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6"
    onKeyDown={event => {
      if (confirm && event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        cancelDeletion();
      }
    }}>
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
      <div><h1 id={`${uid}-title`} className="text-xl font-bold">記事本與日曆</h1>
        <p className={muted + ' mt-1'}>記下待辦和行程，資料只存這個瀏覽器。</p></div>
      {typeof onBack === 'function' && <button type="button" className={button} onClick={onBack}>返回</button>}
    </header>
    <nav aria-label="記事與行程" className="flex flex-wrap gap-2">
      {[['notes', '記事本'], ['calendar', '日曆']].map(([id, label]) => <button key={id} ref={id==='calendar'?quickCalendarTab:quickNotesTab} type="button" className={mode === id ? primary : button} aria-pressed={mode === id} onClick={() => { setMode(id); setMessage(''); setConfirm(null); }}>{label}</button>)}
    </nav>
    {blocked && <p role="alert">無法讀取記事與行程，沒有覆寫原本的內容。請確認瀏覽器的網站資料設定。</p>}
    <p role="status" className={muted}>{message}</p>
    {alerts.length > 0 && <aside className={pane} aria-label="行程提醒">
      <div role="status">
        <h2 className="font-semibold">行程提醒</h2>
        <ul className="mt-2 space-y-1">{alerts.map((item, index) => <li key={`${item.id}-${index}`} className="break-words">{item.title}：{item.day} {item.time}</li>)}</ul>
      </div>
      <button type="button" className={button + ' mt-2'} onClick={() => setAlerts([])}>關閉提醒</button>
    </aside>}
    {mode === 'notes' ? <div className="grid gap-4 md:grid-cols-2">
      {!blocked && (data.notes.length > 0 || !noteEditorOpen) && <div className={pane+' flex flex-col items-start gap-3 sm:flex-row md:col-span-2'}>
        {data.notes.length > 0 && <div className="w-full min-w-0 sm:w-auto sm:flex-1">
          <label htmlFor={`${uid}-note-search`} className="block text-sm">搜尋記事</label>
          <div className="flex items-start gap-2">
            <input id={`${uid}-note-search`} ref={searchNotesInput} type="search" autoComplete="off" maxLength={120} className={input+' [&::-webkit-search-cancel-button]:appearance-none'} value={noteQuery} onChange={e=>changeNoteQuery(e.target.value)} placeholder="標題或內容" />
            {noteQuery && <button type="button" className={button+' mt-1 shrink-0'} onClick={()=>{changeNoteQuery('');searchNotesInput.current?.focus();}}>清除搜尋</button>}
          </div>
          {searchingNotes && data.notes.length > 0 && <p role="status" className={muted+' mt-2'}>{visibleNotes.length ? `找到 ${visibleNotes.length} 則記事` : '找不到符合的記事。'}</p>}
        </div>}
        <button type="button" className={(noteEditorOpen ? button : primary)+(data.notes.length ? ' sm:mt-6' : '')}
          aria-controls={`${uid}-note-editor`} aria-expanded={noteEditorOpen}
          onClick={() => { if (noteEditorOpen) setNoteEditorOpen(false); else openNoteEditor(); }}>
          {noteEditorOpen ? '收起表單' : note.id ? '繼續編輯' : note.title || note.body ? '繼續草稿' : '新增記事'}
        </button>
      </div>}
      {!blocked && <form id={`${uid}-note-editor`} hidden={!noteEditorOpen} className={pane + ' space-y-3'} onSubmit={submitNote}>
        <h2 className="font-semibold">{note.id ? '編輯記事' : '新增記事'}</h2>
        <label className="block text-sm">記事標題<input ref={titleInput} className={input} required maxLength={LIMITS.title} value={note.title} onChange={e => setNote({ ...note, title: e.target.value })} /></label>
        <label className="block text-sm">內容<textarea aria-label="內容" className={input} rows={5} maxLength={LIMITS.body} value={note.body} onChange={e => setNote({ ...note, body: e.target.value })} /></label>
        <div className="flex flex-wrap gap-2"><button className={primary}>儲存記事</button>{note.id && <button className={button} type="button" onClick={() => setNote(emptyNote())}>取消編輯</button>}</div>
      </form>}
      <section className={pane+(!noteEditorOpen || blocked ? ' md:col-span-2' : '')} aria-labelledby={`${uid}-notes`}>
        <h2 id={`${uid}-notes`} ref={listHeading} tabIndex={-1} className="font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">我的記事</h2>
        {visibleNotes.length ? <ul className="mt-2 divide-y divide-zinc-200 dark:divide-zinc-700">{visibleNotes.map(item => <li key={item.id} className="py-3">
          <h3 className="break-words font-medium">{item.title}</h3><p className="whitespace-pre-wrap break-words text-sm">{item.body}</p>
          {actions('notes', item)}
        </li>)}</ul> : !data.notes.length && <p className={muted + ' mt-2'}>還沒有記事。</p>}
      </section>
    </div> : <>
      <div className="organizer-calendar-layout">
        <section className="organizer-month-pane" aria-labelledby={`${uid}-month`}>
          <header className="organizer-month-header">
            <div className="min-w-0">
              <h2 id={`${uid}-month`} className={muted}>月曆</h2>
              <p className="organizer-month-title">{monthLabel}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" className={button} onClick={()=>moveMonth(-1)}>上個月</button>
              <button type="button" className={button} onClick={goToToday}>今天</button>
              <button type="button" className={button} onClick={()=>moveMonth(1)}>下個月</button>
            </div>
          </header>
          <div className="organizer-month-grid">
            {['一','二','三','四','五','六','日'].map(day=><span className={muted+' organizer-weekday'} key={day}>{day}</span>)}
            {Array.from({length:(month.getDay()+6)%7},(_,i)=><span key={`blank-${i}`} aria-hidden="true" />)}
            {dates.map((date,i)=>{
              const entries = eventsByDay.get(date) ?? [];
              const total = entries.length;
              return <button key={date} type="button" aria-label={`${date}，${total} 個行程`} aria-current={date===today?'date':undefined} aria-pressed={dayFilter===date} onClick={()=>filterDay(date)} className="organizer-month-day">
                <span className="organizer-day-number">{i+1}</span>
                {total > 0 && <>
                  <span className="organizer-day-count" aria-hidden="true">{total}</span>
                  <span className="organizer-day-preview" aria-hidden="true">{entries[0].title}</span>
                </>}
              </button>;
            })}
          </div>
        </section>
        <section className={pane+' organizer-agenda-pane space-y-3'} aria-labelledby={`${uid}-events`}>
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 id={`${uid}-events`} ref={listHeading} tabIndex={-1} className="font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">行程列表</h2>
            {!blocked && <button type="button" aria-controls={`${uid}-event-editor`} aria-expanded={eventEditorOpen} className={eventEditorOpen ? button : primary}
              onClick={() => { if (eventEditorOpen) setEventEditorOpen(false); else openEventEditor(true); }}>
              {eventEditorOpen ? '收起表單' : event.id ? '繼續編輯' : eventDraftChanged ? '繼續草稿' : '新增行程'}
            </button>}
          </header>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p role="status" className={muted}>{dayFilter === today && events.length > 0 ? `今天有 ${events.length} 個行程` : `${agendaLabel} · ${events.length} 個行程`}</p>
            <div className="flex flex-wrap gap-2">
              {(dayFilter || agendaScope === 'all') && <button className={button} type="button" onClick={() => showAgenda('month', true)}>查看當月</button>}
              {(dayFilter || agendaScope !== 'all') && <button className={button} type="button" onClick={() => showAgenda('all', true)}>查看所有日期</button>}
            </div>
          </div>
          {events.length ? <div className="space-y-3">{Array.from(agendaGroups, ([day, entries]) => {
            const dayTitle = `${uid}-agenda-${day}`;
            return <div key={day} className="rounded-lg border border-zinc-200 dark:border-zinc-700">
              <h3 id={dayTitle} className="rounded-t-lg bg-paper px-3 py-2 text-sm font-semibold dark:bg-obsidian">
                <time dateTime={day}>{agendaDateLabel(day, agendaScope === 'all' && !dayFilter)}</time>
                {day === today && <span className={muted+' ml-2 font-normal'}>今天</span>}
              </h3>
              <ul aria-labelledby={dayTitle} className="divide-y divide-zinc-200 dark:divide-zinc-700">{entries.map(item => <li key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 px-3 py-3">
                <time dateTime={`${item.day}T${item.time}`} className="pt-0.5 font-mono text-sm font-semibold tabular-nums">{item.time}</time>
                <div className="min-w-0">
                  <h4 className="break-words font-medium">{item.title}</h4>
                  <p className={muted}>{REMINDERS.find(reminder => reminder.id === item.reminder).label}</p>
                  {item.detail && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{item.detail}</p>}
                  {actions('events', item)}
                </div>
              </li>)}</ul>
            </div>;
          })}</div> : <p className={muted + ' mt-2'}>{dayFilter === today ? '今天沒有行程。' : dayFilter ? '這天沒有行程。' : agendaScope === 'month' && ordered.length ? '這個月沒有行程。' : '還沒有行程。'}</p>}
          <div className="border-t border-zinc-200 pt-2 dark:border-zinc-700">
          <label className="mt-2 block text-sm">依日期篩選<input type="date" className={dateInput} min="1900-01-01" max="9999-12-31" value={dayFilter} onChange={e => filterDay(e.target.value)} /></label>
          </div>
        </section>
        {!blocked && <div className="organizer-calendar-settings min-w-0 space-y-3">
          <form id={`${uid}-event-editor`} hidden={!eventEditorOpen} className={pane + ' space-y-3'} onSubmit={submitEvent}>
            <h2 className="font-semibold">{event.id ? '編輯行程' : '新增行程'}</h2>
            <label className="block text-sm">行程名稱<input ref={titleInput} className={input} required maxLength={LIMITS.title} value={event.title} onChange={e => changeEvent({ title: e.target.value })} /></label>
            <label className="block text-sm">日期<input type="date" className={dateInput} min="1900-01-01" max="9999-12-31" required value={event.day} onChange={e => changeEvent({ day: e.target.value })} /></label>
            <label className="block text-sm">時間<input type="time" className={dateInput} required value={event.time} onChange={e => changeEvent({ time: e.target.value })} /></label>
            <ReminderSelect label="提醒" value={event.reminder} onChange={e => changeEvent({ reminder: e.target.value })} />
            <label className="block text-sm">備註<textarea className={input} rows={2} maxLength={LIMITS.detail} value={event.detail} onChange={e => changeEvent({ detail: e.target.value })} /></label>
            <div className="flex flex-wrap gap-2"><button className={primary}>儲存行程</button>{event.id && <button className={button} type="button" onClick={() => resetEvent()}>取消編輯</button>}</div>
          </form>
          <details className={pane}>
            <summary className="min-h-11 cursor-pointer rounded-md py-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">預設提醒設定</summary>
            <p className={muted}>提醒只在此頁開著時顯示。需要離線提醒，請把 .ics 匯入你的行事曆。</p>
            <div className="mt-2"><ReminderSelect label="新行程預設提醒" value={defaultReminder} onChange={e => updateDefault(e.target.value)} /></div>
          </details>
        </div>}
      </div>
    </>}
  </section>;
}
