import React,{useEffect,useRef,useState} from 'react';
import {csvToXlsx,inspectXlsx,xlsxToCsv,SHEET_LIMITS} from './sheets.mjs';
const button='min-h-11 rounded-lg border border-zinc-300 px-4 text-sm focus-visible:outline focus-visible:outline-gold dark:border-zinc-700';
const control='mt-1 block min-h-11 w-full min-w-0 rounded border border-zinc-300 bg-paper px-2 py-2 text-base dark:border-zinc-700 dark:bg-obsidian';
export default function SheetToolsWorkspace({onBack}){
 const [mode,setMode]=useState('csv'),[source,setSource]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState(''),[selected,setSelected]=useState('');
 const counter=useRef(0),title=useRef(null);
 useEffect(()=>{title.current?.focus();return()=>{counter.current++;};},[]);
 function switchMode(next){
  if(next===mode)return;
  counter.current++;setMode(next);setSource(null);setSelected('');setBusy(false);setError('');setStatus('');
 }
 async function choose(e){
  const file=e.currentTarget.files?.[0],run=++counter.current;
  e.currentTarget.value='';setSource(null);setSelected('');setError('');setStatus('');setBusy(false);
  if(!file)return;
  if(!file.name.toLowerCase().endsWith(`.${mode}`)){setError(`請選擇 .${mode} 檔。`);return;}
  if(!file.size||file.size>SHEET_LIMITS.bytes){setError('檔案不能空白，大小上限為 4 MiB。');return;}
  setBusy(true);
  try{
   const bytes=new Uint8Array(await file.arrayBuffer()),names=mode==='xlsx'?await inspectXlsx(bytes):[];
   if(run!==counter.current)return;
   if(mode==='xlsx'&&!names.length)throw Error('找不到可匯出的工作表。');
   setSource({bytes,names,filename:file.name});setSelected(names[0]||'');
  }catch(err){if(run===counter.current)setError(err?.message||'讀取失敗。');}
  finally{if(run===counter.current)setBusy(false);}
 }
 async function download(){
  if(!source||busy)return;
  const run=++counter.current;setBusy(true);setStatus('');setError('');
  try{
   const data=mode==='csv'?csvToXlsx(source.bytes):await xlsxToCsv(source.bytes,selected);
   if(run!==counter.current)return;
   const mime=mode==='csv'?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'text/csv;charset=utf-8';
   const url=URL.createObjectURL(new Blob([data],{type:mime}));
   const a=document.createElement('a');a.download=mode==='csv'?'kdl-sheet.xlsx':'kdl-sheet.csv';a.href=url;a.hidden=true;
   document.body.append(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);}
   setStatus('已產生檔案，請看下載清單。');
  }catch(err){if(run===counter.current)setError(err?.message||'轉換失敗。');}
  finally{if(run===counter.current)setBusy(false);}
 }
 return <section aria-labelledby="kdl-sheets-title" className="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:px-6">
  <button type="button" className={button} onClick={()=>{counter.current++;onBack?.();}}>返回模組中心</button>
  <h1 id="kdl-sheets-title" ref={title} tabIndex={-1} className="text-xl font-bold">CSV 與 Excel 互轉</h1>
  <p className="text-sm text-slateink dark:text-zinc-400">檔案只在瀏覽器處理，不會上傳。</p>
  <div role="group" aria-label="轉換方向" className="flex flex-wrap gap-2">{[['csv','CSV 轉 Excel'],['xlsx','Excel 轉 CSV']].map(([key,label])=><button key={key} type="button" aria-pressed={mode===key} className={button+' aria-pressed:border-gold aria-pressed:bg-gold-muted aria-pressed:font-semibold'} onClick={()=>switchMode(key)}>{label}</button>)}</div>
  <div className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
   <label className="block text-sm font-semibold">{mode==='csv'?'選擇 CSV':'選擇 XLSX'}<input key={mode} type="file" accept={mode==='csv'?'.csv,text/csv':'.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'} className={control} onChange={choose} /></label>
   {source&&<p className="break-all text-sm">已選擇：{source.filename}</p>}
   {mode==='xlsx'&&source&&<label className="block text-sm font-semibold">工作表<select aria-label="工作表" className={control} value={selected} onChange={e=>{setSelected(e.target.value);setStatus('');setError('');}} disabled={busy}>{source.names.map(name=><option key={name}>{name}</option>)}</select></label>}
   <button type="button" className={button+' bg-charcoal text-white disabled:opacity-50 dark:bg-gold dark:text-charcoal'} onClick={download} disabled={busy||!source}>{mode==='csv'?'下載 Excel':'下載 CSV'}</button>
   {(status||busy)&&<p role="status" className="text-sm">{busy?'處理中…':status}</p>}
   {error&&<p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
  </div>
  <details className="rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800"><summary className="cursor-pointer">支援格式與限制</summary><p className="mt-2">支援 UTF-8 CSV 和未加密、不含巨集及外部連結的 XLSX。每檔上限 4 MiB，每張表最多 10,000 列、200 欄、150,000 格。</p><p className="mt-2">CSV 轉 Excel 時保留為文字。Excel 轉 CSV 只匯出選定工作表的值，不含格式或公式；看起來像公式的文字會加上單引號。若用 Excel 再開 CSV，請把編號欄設為文字，避免自動去掉前導零。</p></details>
 </section>;
}
