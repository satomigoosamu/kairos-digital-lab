import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, Plus } from 'lucide-react';
import { DRAFT_KEY, MAX_ROWS, MAX_TITLE, MAX_NOTE, STATUS, newChecklist, decodeChecklist, encodeChecklist, buildHandoff } from './inspection.mjs';

const soft='inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-300 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-40 dark:border-zinc-700';
const field='block min-h-11 w-full rounded-lg border border-zinc-300 bg-paper px-2.5 py-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian';
const card='rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-obsidian-surface sm:p-4';

function initialDraft(){
 let raw;
 try{raw=localStorage.getItem(DRAFT_KEY);}
 catch{return {raw:undefined,data:newChecklist(),warning:'瀏覽器不允許讀取草稿。仍可匯出交接文字。'};}
 try{return {raw,data:decodeChecklist(raw),warning:''};}
 catch{return {raw,data:newChecklist(),warning:'舊草稿讀不到。只有按下儲存才會取代它。'};}
}

export default function InspectionWorkspace({onBack}){
 const [initial]=useState(initialDraft);
 const snapshot=useRef(initial.raw), nextId=useRef(1+Math.max(0,...initial.data.rows.map(r=>r.id)));
 const title=useRef(null);
 const [draft,setDraft]=useState(initial.data);
 const [dirty,setDirty]=useState(false);
 const [hasDraft,setHasDraft]=useState(typeof initial.raw==='string');
 const [warning,setWarning]=useState(initial.warning);
 const [notice,setNotice]=useState('');
 useEffect(()=>{title.current?.focus();},[]);
 function update(transform){setDraft(transform);setDirty(true);setNotice('');}
 function patch(id,change){update(data=>({...data,rows:data.rows.map(r=>r.id===id?{...r,...change}:r)}));}
 function add(){
  if(draft.rows.length>=MAX_ROWS)return;
  const id=nextId.current++;
  update(data=>({...data,rows:[...data.rows,{id,label:'',status:'pending',note:''}]}));
 }
 function sameSnapshot(){
  if(localStorage.getItem(DRAFT_KEY)===snapshot.current)return true;
  setWarning('另一個分頁已更動草稿，這頁未覆蓋。可先匯出目前內容，再重開工具。');
  setNotice('');
  return false;
 }
 function save(){
  try{
   const raw=encodeChecklist(draft);
   if(!sameSnapshot())return;
   localStorage.setItem(DRAFT_KEY,raw);snapshot.current=raw;
   setHasDraft(true);setDirty(false);setWarning('');setNotice('草稿已存在此瀏覽器。');
  }catch{setWarning('草稿未儲存。目前內容還在這頁，可先匯出。');setNotice('');}
 }
 function clearSaved(){
  if(!window.confirm('清除此瀏覽器的巡檢草稿？目前畫面會保留，也可以先匯出。'))return;
  try{
   if(!sameSnapshot())return;
   localStorage.removeItem(DRAFT_KEY);snapshot.current=null;
   setHasDraft(false);setDirty(true);setWarning('');setNotice('已清除本機草稿，這頁內容仍在。');
  }catch{setWarning('無法清除草稿；未變更目前內容。');}
 }
 function download(){
  let text;
  try{text=buildHandoff(draft);}
  catch(err){setWarning(err.message);setNotice('');return;}
  try{
   const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
   const a=document.createElement('a');a.href=url;a.download='kdl-inspection-handoff.txt';
   a.hidden=true;document.body.appendChild(a);
   try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
   setNotice('已產生交接檔。請確認瀏覽器的下載清單。');
  }catch{setWarning('無法匯出交接檔，請重試。');}
 }
 const count=(id)=>draft.rows.filter(r=>r.status===id).length;
 return <section aria-labelledby="kdl-inspection-title" className="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:px-6">
   <button type="button" className={soft} onClick={onBack}><ArrowLeft size={16} aria-hidden="true" />返回模組中心</button>
   <header>
     <h1 id="kdl-inspection-title" ref={title} tabIndex={-1} className="text-xl font-bold">現場巡檢與交接</h1>
     <p className="mt-1 text-sm text-slateink dark:text-zinc-400">不用登入，資料不上傳。只在按儲存後保留一份本機草稿。請勿填入公司機密或個資。</p>
   </header>
   <div className={card}>
     <label htmlFor="kdl-inspect-name" className="mb-2 block text-sm font-semibold">交接名稱 <span className="font-normal text-slateink dark:text-zinc-400">選填</span></label>
     <input id="kdl-inspect-name" className={field} maxLength={MAX_TITLE} value={draft.title} onChange={e=>{const value=e.currentTarget.value;update(data=>({...data,title:value}));}} placeholder="例如：本週設備巡檢" />
   </div>
   <div className="flex flex-wrap items-center justify-between gap-2">
     <h2 className="text-sm font-semibold">巡檢項目</h2>
     <span className="text-xs text-slateink dark:text-zinc-400">未檢 {count('pending')} · 已完成 {count('done')} · 待追蹤 {count('followup')}</span>
   </div>
   {draft.rows.map((row,index)=><fieldset key={row.id} className={card+' min-w-0 space-y-2'}>
     <legend className="px-1 text-xs text-slateink dark:text-zinc-400">項目 {index+1}</legend>
     <div className="flex items-center gap-2">
       <input className={field+' min-w-0 flex-1'} aria-label={`第 ${index+1} 項名稱`} maxLength={MAX_TITLE} placeholder="輸入巡檢項目" value={row.label} onChange={e=>patch(row.id,{label:e.target.value})} />
       <button type="button" aria-label={`移除項目 ${index+1}`} className={soft} onClick={()=>update(data=>({...data,rows:data.rows.filter(r=>r.id!==row.id)}))}>移除</button>
     </div>
     <div role="group" aria-label={`第 ${index+1} 項狀態`} className="grid grid-cols-3 gap-1">
       {Object.entries(STATUS).map(([id,label])=><button type="button" key={id} aria-pressed={row.status===id} onClick={()=>patch(row.id,{status:id})} className={soft+' px-1.5 aria-pressed:border-gold aria-pressed:bg-gold-muted aria-pressed:font-semibold'}>{label}</button>)}
     </div>
     <label htmlFor={`kdl-inspect-note-${row.id}`} className="block text-xs text-slateink dark:text-zinc-400">交接備註 <span>選填</span></label>
     <textarea id={`kdl-inspect-note-${row.id}`} aria-label={`第 ${index+1} 項備註`} className={field} rows={2} maxLength={MAX_NOTE} placeholder="記下要確認的事或下一步" value={row.note} onChange={e=>patch(row.id,{note:e.target.value})} />
   </fieldset>)}
   <button type="button" className={soft} onClick={add} disabled={draft.rows.length>=MAX_ROWS}><Plus size={16} aria-hidden="true" />新增巡檢項目</button>
   <div className={card+' space-y-2'}>
     <h2 className="text-sm font-semibold">儲存與交接</h2>
     <div className="flex flex-wrap gap-2">
       <button type="button" className={soft} onClick={save}>儲存本機草稿</button>
       <button type="button" onClick={download} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-charcoal px-3 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:bg-gold dark:text-charcoal"><Download size={16} aria-hidden="true" />下載交接文字</button>
       {hasDraft && <button type="button" onClick={clearSaved} className={soft}>清除本機草稿</button>}
     </div>
     {dirty && <p className="text-xs text-slateink dark:text-zinc-400">已有未儲存的變更。</p>}
     {warning && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{warning}</p>}
     <p role="status" className="text-sm text-slateink dark:text-zinc-400">{notice}</p>
   </div>
 </section>;
}
