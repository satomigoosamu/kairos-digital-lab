import ConverterBackupControls from './ConverterBackupControls';
import React, {useId,useState} from 'react';
import {CATEGORIES,DEFAULT_PINNED,categoryById,unitById} from './unitDefinitions.js';
import {convert,formatValue,formula,matchesCategory,PRECISIONS} from './conversionCore.js';
import {load,save,addShortcut,addHistory,pairKey,movePinned} from './converterStorage.js';
const panel='rounded-lg border border-[#E4E4E7] bg-white dark:border-zinc-700 dark:bg-[#1E1E22]';
const control='min-h-11 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A17A30] disabled:opacity-40 dark:border-zinc-600 dark:bg-[#121214] dark:text-zinc-100';
const btn=control+' hover:border-[#A17A30]';
const primary='min-h-11 rounded-md bg-[#18181B] px-4 py-2 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A17A30] disabled:opacity-40 dark:bg-[#C5A059] dark:text-[#18181B]';
const muted='text-sm text-[#52525B] dark:text-zinc-300';
const mono='font-[JetBrains_Mono,ui-monospace,monospace] tabular-nums';
const refs={gauge:'表壓',absolute:'絕對壓力',differential:'差壓'};
const getStorage=()=>{try{return window.localStorage;}catch{return null;}};
const makePair=(id)=>{const c=categoryById(id);return {category:id,from:c.pair[0],to:c.pair[1],reference:'gauge'};};
const label=(p,which)=>unitById(p.category,p[which]).label;
const pairText=p=>`${label(p,'from')} → ${label(p,'to')}${p.category==='pressure'?` · ${refs[p.reference]}`:''}`;
function SectionToggle({open,onClick,children,controls}){return <button type="button" className="flex min-h-11 w-full items-center justify-between gap-3 text-left font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A17A30]" aria-expanded={open} aria-controls={controls} onClick={onClick}>{children}<span aria-hidden="true">{open?'−':'+'}</span></button>;}
export default function EngineeringConverter(){
 const uid=useId();
 const [initial]=useState(()=>load(getStorage()));
 const [data,setData]=useState(initial.data);
 const [warning,setWarning]=useState(initial.warning);
 const [pair,setPair]=useState(()=>makePair(initial.data.pinned[0]||'pressure'));
 const [raw,setRaw]=useState('');
 const [editing,setEditing]=useState(false),[expanded,setExpanded]=useState(false),[search,setSearch]=useState('');
 const [showAll,setShowAll]=useState(false),[showHistory,setShowHistory]=useState(false),[showShortcuts,setShowShortcuts]=useState(false);
 const [confirm,setConfirm]=useState(null),[message,setMessage]=useState('');
 const c=categoryById(pair.category), result=convert(pair.category,pair.from,pair.to,raw,pair.reference);
 const hidden=CATEGORIES.filter(x=>!data.pinned.includes(x.id)), filtered=hidden.filter(x=>matchesCategory(x,search));
 const shortcutExists=data.shortcuts.some(p=>pairKey(p)===pairKey(pair));
 // Save only user-triggered mutations, not mount or render; failed storage leaves in-memory state usable.
 function update(next){setData(next);const persisted=save(getStorage(),next);setWarning(persisted?'':'無法儲存本機配置；目前變更僅保留在本頁。');return persisted;}
 function choose(id){if(id===pair.category)return;setPair(makePair(id));setRaw('');setMessage('');setShowAll(false);}
 function recall(p,value=''){setPair({category:p.category,from:p.from,to:p.to,reference:p.reference});setRaw(value);setMessage('');setShowAll(false);}
 function pin(id){if(!data.pinned.includes(id))update({...data,pinned:[...data.pinned,id]});}
 function unpin(id){update({...data,pinned:data.pinned.filter(x=>x!==id)});}
 function swap(){if(!result.ok)return;setRaw(String(result.value));setPair({...pair,from:pair.to,to:pair.from});setMessage('');}
 async function copy(value,unit){try{await navigator.clipboard.writeText(`${value} ${unit}${pair.category==='pressure'?`（${refs[pair.reference]}）`:''}`);setMessage('已複製換算結果。');}catch{setMessage('無法存取剪貼簿，請手動選取數值複製。');}}
 function applyConfirm(){if(confirm==='reset'){update({...data,pinned:[...DEFAULT_PINNED]});setMessage('已恢復預設常用工具；快捷組合與歷史保留。');}else if(confirm==='history'){update({...data,history:[]});setMessage('已清除歷史紀錄。');}setConfirm(null);}
 const resultText=result.ok?formatValue(result.value,data.precision):'—';
 const sources=[...new Set([unitById(pair.category,pair.from).source,unitById(pair.category,pair.to).source])];
 return <section className="mx-auto max-w-5xl bg-[#FAF9F6] px-4 py-5 text-[#18181B] dark:bg-[#121214] dark:text-zinc-100 sm:px-6" style={{fontFamily:'Inter, "Noto Sans TC", sans-serif'}} aria-labelledby={`${uid}-title`}>
  <header className="mb-5 border-b border-[#E4E4E7] pb-4 dark:border-zinc-700"><p className="mb-1 text-xs tracking-wider text-[#52525B] dark:text-zinc-400">工程工具 / Engineering</p><h1 id={`${uid}-title`} className="text-2xl font-semibold tracking-tight sm:text-3xl">工程單位換算</h1><p className={muted+' mt-1'}>本機計算，依工作需求配置常用工具。</p></header>
  {warning&&<p role="alert" className="mb-4 border-l-2 border-[#C5A059] pl-3 text-sm">{warning}</p>}
  <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
   <div className="min-w-0 space-y-4">
    <div><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">我的常用工具</h2><button type="button" className={btn} aria-pressed={editing} onClick={()=>{setEditing(!editing);setConfirm(null);if(!editing)setExpanded(true);}}>{editing?'完成編輯':'編輯常用'}</button></div>
     {data.pinned.length===0&&<p className={muted}>尚未設定常用工具，可從更多工具加入。</p>}
     <div className="flex flex-wrap gap-2" aria-label="常用換算類別">
      {data.pinned.map((id,i)=><div key={id} className={editing?'flex max-w-full flex-wrap items-center gap-1 rounded-md border border-zinc-300 p-1 dark:border-zinc-600':''}>
       <button type="button" aria-pressed={pair.category===id} className={pair.category===id?primary:btn} onClick={()=>choose(id)}>{categoryById(id).label}</button>
       {editing&&<><button type="button" className={btn+' px-2'} aria-label={`將${categoryById(id).label}往前移`} disabled={i===0} onClick={()=>update({...data,pinned:movePinned(data.pinned,i,-1)})}>↑</button><button type="button" className={btn+' px-2'} aria-label={`將${categoryById(id).label}往後移`} disabled={i===data.pinned.length-1} onClick={()=>update({...data,pinned:movePinned(data.pinned,i,1)})}>↓</button><button type="button" className={btn+' px-2'} aria-label={`收納${categoryById(id).label}`} onClick={()=>unpin(id)}>移除</button></>}
      </div>)}
      {!editing&&<button type="button" className={btn} aria-label="新增常用工具" onClick={()=>{setEditing(true);setExpanded(true);}}>＋</button>}
     </div>
     {editing&&<button type="button" className={btn+' mt-2'} onClick={()=>setConfirm('reset')}>恢復預設常用</button>}{confirm==='reset'&&<div className="mt-2 border-l-2 border-[#C5A059] p-2"><p role="alert" className={muted}>恢復預設常用工具？快捷組合與歷史將保留。</p><div className="mt-2 flex flex-wrap gap-2"><button type="button" className={primary} onClick={applyConfirm}>確認</button><button type="button" className={btn} onClick={()=>setConfirm(null)}>取消</button></div></div>}
    </div>
    <div className={panel+' min-w-0 p-4 sm:p-6'}><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold">{c.label}</h2>{!data.pinned.includes(c.id)&&<button className={btn} type="button" onClick={()=>pin(c.id)}>＋ 加入常用</button>}</div>
     {c.id==='pressure'&&<div className="mb-4"><label className={muted+' block'} htmlFor={`${uid}-ref`}>壓力基準（換算前後相同）</label><select className={control+' mt-1 w-full'} id={`${uid}-ref`} value={pair.reference} onChange={e=>setPair({...pair,reference:e.target.value})}>{Object.entries(refs).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>}
     <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,11rem)]"><div className="min-w-0"><label htmlFor={`${uid}-raw`} className={muted+' block'}>原始數值</label><input id={`${uid}-raw`} name="conversion-value" type="text" inputMode="decimal" autoComplete="off" maxLength={128} value={raw} onChange={e=>{setRaw(e.target.value);setMessage('');}} aria-invalid={raw!==''&&!result.ok} aria-describedby={`${uid}-error`} placeholder="例如 10、0.25、1e3…" className={control+' '+mono+' mt-1 w-full text-xl'}/></div><div className="min-w-0"><label className={muted+' block'} htmlFor={`${uid}-from`}>原始單位</label><select className={control+' mt-1 w-full'} id={`${uid}-from`} value={pair.from} onChange={e=>setPair({...pair,from:e.target.value})}>{c.units.map(u=><option key={u.id} value={u.id}>{u.label}</option>)}</select></div></div>
     <div className="my-3 flex justify-end"><button type="button" className={btn} disabled={!result.ok} onClick={swap}>↕ 互換單位與數值</button></div>
     <div className="grid min-w-0 grid-cols-1 gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-700 sm:grid-cols-[minmax(0,1fr)_minmax(0,11rem)]"><div className="min-w-0"><p id={`${uid}-outlabel`} className={muted}>換算結果</p><output aria-labelledby={`${uid}-outlabel`} className={mono+' block break-all py-2 text-3xl font-semibold sm:text-4xl'} aria-live="polite">{resultText}</output></div><div className="min-w-0"><label className={muted+' block'} htmlFor={`${uid}-to`}>目標單位</label><select className={control+' mt-1 w-full'} id={`${uid}-to`} value={pair.to} onChange={e=>setPair({...pair,to:e.target.value})}>{c.units.map(u=><option key={u.id} value={u.id}>{u.label}</option>)}</select></div></div>
     <p id={`${uid}-error`} className="min-h-6 text-sm text-red-700 dark:text-red-300" role="status">{raw!==''&&!result.ok?result.error:''}</p>
     <div className="flex flex-wrap items-end gap-2"><button type="button" className={primary} disabled={!result.ok} onClick={()=>copy(resultText,label(pair,'to'))}>複製結果</button><button type="button" className={btn} disabled={!result.ok} onClick={()=>{const persisted=update(addHistory(data,pair,raw));setMessage(persisted?'已儲存至最近歷史。':'已加入本頁歷史，未能寫入本機儲存。');}}>儲存紀錄</button><button type="button" className={btn} disabled={shortcutExists} onClick={()=>{const persisted=update(addShortcut(data,pair));setShowShortcuts(true);setMessage(persisted?'已加入快捷組合。':'已加入本頁快捷組合，未能寫入本機儲存。');}}>{shortcutExists?'已收藏組合':'收藏組合'}</button><div className="min-w-0 sm:ml-auto"><label htmlFor={`${uid}-precision`} className={muted+' block text-xs'}>顯示小數位上限</label><select id={`${uid}-precision`} className={control+' mt-1'} value={data.precision} onChange={e=>update({...data,precision:Number(e.target.value)})}>{PRECISIONS.map(n=><option key={n} value={n}>{n} 位</option>)}</select></div></div>
     <div className="mt-4 border-l-2 border-[#C5A059] bg-[#FAF9F6] p-3 dark:bg-[#121214]"><p className={mono+' break-words text-sm'}>{formula(c.id,pair.from,pair.to)}</p><p className={muted+' mt-2'}>{c.note}</p><p className={muted+' mt-2'}>公式係數為顯示近似值。來源：{sources.map((url,i)=><React.Fragment key={url}>{i>0?' · ':''}<a className="underline underline-offset-2" href={url} target="_blank" rel="noreferrer">{url.includes('nist.gov')?'NIST SP 811':'臺南市東南地政事務所'}</a></React.Fragment>)}</p></div>
     <div className="mt-4 border-t border-zinc-200 dark:border-zinc-700"><SectionToggle open={showAll} onClick={()=>setShowAll(!showAll)} controls={`${uid}-all`}>其他單位對照</SectionToggle><div id={`${uid}-all`} hidden={!showAll}>{c.units.filter(u=>u.id!==pair.from).map(u=>{const r=convert(c.id,pair.from,u.id,raw,pair.reference);return <div key={u.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 border-t border-zinc-100 py-2 text-sm dark:border-zinc-700"><span className="break-words">{u.label}</span><span className={mono+' break-all text-right'}>{r.ok?formatValue(r.value,data.precision):'—'}</span><button type="button" className={btn+' px-2'} disabled={!r.ok} aria-label={`複製${u.label}結果`} onClick={()=>copy(formatValue(r.value,data.precision),u.label)}>複製</button></div>})}</div></div>
     <p role="status" className={muted+' mt-2 min-h-5'}>{message}</p>
    </div>
    <div className="border-y border-zinc-200 py-1 dark:border-zinc-700"><SectionToggle open={expanded} onClick={()=>setExpanded(!expanded)} controls={`${uid}-more`}>更多換算工具（{hidden.length}）</SectionToggle><div id={`${uid}-more`} hidden={!expanded} className="pb-3"><label className={muted+' block'} htmlFor={`${uid}-search`}>搜尋類別或單位</label><input id={`${uid}-search`} name="tool-search" autoComplete="off" className={control+' mt-1 w-full'} value={search} onChange={e=>setSearch(e.target.value)} placeholder="例如：面積、CFM、psi"/>{filtered.map(x=><div key={x.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 py-2 dark:border-zinc-700"><button type="button" className={btn} onClick={()=>{choose(x.id);if(!editing)setExpanded(false);}}>{x.label}</button><button type="button" className={btn} aria-label={`加入${x.label}至常用`} onClick={()=>pin(x.id)}>＋ 常用</button></div>)}{filtered.length===0&&<p className={muted+' py-3'}>{hidden.length?'沒有符合的工具。':'所有工具均已加入常用。'}</p>}</div></div>
   </div>
   <aside className="min-w-0 space-y-3 lg:border-l lg:border-zinc-200 lg:pl-4 dark:lg:border-zinc-700" aria-label="快捷與歷史">
    <div className="border-b border-zinc-200 pb-2 dark:border-zinc-700"><SectionToggle open={showShortcuts} onClick={()=>setShowShortcuts(!showShortcuts)} controls={`${uid}-shortcuts`}>快捷組合（{data.shortcuts.length}）</SectionToggle><div id={`${uid}-shortcuts`} hidden={!showShortcuts}>{data.shortcuts.length===0&&<p className={muted}>收藏常用單位組合，即可快速開啟。</p>}{data.shortcuts.map(p=><div key={pairKey(p)} className="mb-2 flex min-w-0 flex-wrap gap-1"><button type="button" className={btn+' min-w-0 flex-1 break-words text-left'} onClick={()=>recall(p)}>{categoryById(p.category).label}<span className="block text-xs">{pairText(p)}</span></button><button type="button" className={btn} aria-label={`移除${pairText(p)}快捷組合`} onClick={()=>update({...data,shortcuts:data.shortcuts.filter(s=>pairKey(s)!==pairKey(p))})}>移除</button></div>)}</div></div>
    <div className="border-b border-zinc-200 pb-2 dark:border-zinc-700"><SectionToggle open={showHistory} onClick={()=>{setShowHistory(!showHistory);setConfirm(null);}} controls={`${uid}-history`}>歷史紀錄（{data.history.length}/20）</SectionToggle><div id={`${uid}-history`} hidden={!showHistory}>{data.history.length===0?<p className={muted}>僅記錄手動儲存的換算。</p>:<><button type="button" className={btn+' mb-2'} onClick={()=>setConfirm('history')}>清除歷史</button>{confirm==='history'&&<div className="mt-2 border-l-2 border-[#C5A059] p-2"><p role="alert" className={muted}>確定清除所有換算歷史？常用工具與快捷組合將保留。</p><div className="mt-2 flex flex-wrap gap-2"><button type="button" className={primary} onClick={applyConfirm}>確認</button><button type="button" className={btn} onClick={()=>setConfirm(null)}>取消</button></div></div>}{data.history.map((h,i)=><button type="button" key={`${h.at}-${i}`} className={btn+' '+mono+' mb-2 block w-full break-all text-left'} onClick={()=>recall(h,h.raw)}><span className="block text-xs">{categoryById(h.category).label}{h.category==='pressure'?`（${refs[h.reference]}）`: ''} · {new Date(h.at).toLocaleString('zh-TW')}</span>{h.raw} {label(h,'from')} → {formatValue(convert(h.category,h.from,h.to,h.raw,h.reference).value,data.precision)} {label(h,'to')}</button>)}</>}</div></div>
    <p className={muted+' text-xs leading-relaxed'}>設定及紀錄僅存此瀏覽器。清除網站資料可能遺失；不會自動同步。</p>
   </aside>
  </div>
  <ConverterBackupControls data={data} onRestored={next=>{setData(next);setWarning('');setConfirm(null);setMessage('換算配置已還原。');}} />
 </section>;
}
