import React,{useEffect,useState} from 'react';
import {STORAGE_KEY, ORGANIZER_CHANGED_EVENT, eventOrder, localDateKey, readOrganizer, reminderDue} from '../organizer/organizer.js';
const body='text-sm text-slateink dark:text-zinc-400';

function readQuickCalendar() {
 const now=Date.now();
 let storage;
 try {storage=window.localStorage;} catch { /* readOrganizer reports it safely. */ }
 const {data,blocked}=readOrganizer(storage);
 const day=localDateKey(new Date(now));
 return {
  blocked,
  recentNotes:data.notes.slice(0,3),
  events:data.events.filter(event=>event.day===day).sort(eventOrder),
  reminders:reminderDue(data.events,now-15*60_000,now),
 };
}
export function useQuickCalendar() {
 const [summary,setSummary]=useState(readQuickCalendar);
 useEffect(()=>{
  const refresh=()=>setSummary(readQuickCalendar());
  const onStorage=event=>{if(event.key===STORAGE_KEY||event.key===null)refresh();};
  const timer=window.setInterval(refresh,15_000);
  window.addEventListener('storage',onStorage);
  window.addEventListener(ORGANIZER_CHANGED_EVENT,refresh);
  document.addEventListener('visibilitychange',refresh);
  return ()=>{
   window.clearInterval(timer);
   window.removeEventListener('storage',onStorage);
   window.removeEventListener(ORGANIZER_CHANGED_EVENT,refresh);
   document.removeEventListener('visibilitychange',refresh);
  };
 },[]);
 return summary;
}

export default function QuickCalendar({summary,onOpenCalendar}){
 const {events,reminders,blocked}=summary;
 return <div className="space-y-3">
  {blocked?<p role="status" className={body}>無法讀取這個瀏覽器的行程。</p>:<>
   {reminders.length>0&&<div className="rounded-lg border border-gold/60 px-3 py-2">
    <h3 className="text-sm font-semibold">到點提醒</h3>
    <ul className="mt-1 space-y-1 text-sm">{reminders.map(e=><li key={e.id} className="break-words">{e.title}<span className={body}> · {e.day} {e.time}</span></li>)}</ul>
   </div>}
   {events.length>0?<ul aria-label="今天的行程" className="divide-y divide-zinc-200 dark:divide-zinc-700">{events.map(e=><li key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-2 text-sm">
    <time dateTime={`${e.day}T${e.time}`} className="font-mono">{e.time}</time><span className="break-words">{e.title}</span>
   </li>)}</ul>:<p className={body}>今天沒有行程。</p>}
  </>}
  <button type="button" onClick={onOpenCalendar} className="min-h-11 rounded-lg bg-charcoal px-3 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:bg-gold dark:text-charcoal">開啟日曆</button>
 </div>;
}
