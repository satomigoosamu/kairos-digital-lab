import React,{useEffect,useId,useRef,useState} from 'react';
import {ArrowLeft,Download} from 'lucide-react';
import {fileSize,MAX_BYTES} from './imageCompress.mjs';
const button='inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-zinc-300 px-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-50 dark:border-zinc-700';
const primary=button+' border-transparent bg-charcoal text-white dark:bg-gold dark:text-charcoal';
const pane='space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-obsidian-surface';
const muted='text-sm text-slateink dark:text-zinc-400';
export default function ImageCompressWorkspace({onBack}){
 const id=useId(),title=useRef(null),active=useRef(null),preview=useRef(null);
 const [file,setFile]=useState(null),[preset,setPreset]=useState('2048'),[quality,setQuality]=useState('standard');
 const [result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{
  title.current?.focus();
  return ()=>{active.current?.abort();if(preview.current)URL.revokeObjectURL(preview.current);};
 },[]);
 function clear(){
  active.current?.abort();active.current=null;
  if(preview.current){URL.revokeObjectURL(preview.current);preview.current=null;}
  setResult(null);setError('');setNotice('');setBusy(false);
 }
 function choose(event){
  const next=event.currentTarget.files?.[0];event.currentTarget.value='';
  if(!next)return;
  clear();setFile(null);
  if(!next.size||next.size>MAX_BYTES){setError('圖片必須在 10 MiB 以內。');return;}
  setFile(next);
 }
 async function compress(){
  if(!file||active.current)return;
  clear();const request=new AbortController();active.current=request;setBusy(true);
  try{
   const {renderCompressedImage}=await import('./renderCompress.mjs');
   request.signal.throwIfAborted();
   const next=await renderCompressedImage(file,preset,quality,request.signal);
   if(active.current!==request)return;
   const smaller=next.blob.size<file.size, usable=smaller||next.size.changed;
   const url=URL.createObjectURL(next.blob);preview.current=url;
   setResult({...next,url,smaller,usable});
   setNotice(smaller?'已產生較小的 JPG。':next.size.changed?'尺寸已縮小，但檔案沒有變小。':'檔案沒有變小，建議保留原檔。');
  }catch(e){if(active.current===request)setError(e?.message||'無法處理這張圖片。');}
  finally{if(active.current===request){active.current=null;setBusy(false);}}
 }
 const dims=({width,height})=>`${width} × ${height} px`;
 return <section aria-labelledby={id+'-title'} className="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:px-6">
  <button type="button" className={button} onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/>返回模組中心</button>
  <header><h1 id={id+'-title'} ref={title} tabIndex={-1} className="text-xl font-bold">圖片壓縮與縮尺寸</h1>
  <p className={muted}>把 JPG 或 PNG 另存成 JPG，先比較檔案大小。原檔不變，也不會上傳。</p></header>
  <div className={pane}>
   <div className="relative inline-flex min-h-11 items-center rounded-lg border border-zinc-300 px-3 text-sm font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-gold dark:border-zinc-700">
    <label htmlFor={id+'-file'}>選擇圖片</label><input id={id+'-file'} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={choose}/>
   </div>
   <p className={muted}>每次一張、10 MiB 以內。PNG 透明處會變成白底。</p>
   {file&&<p className={muted+' break-all'}>{file.name}・{fileSize(file.size)}</p>}
   <div className="grid gap-3 sm:grid-cols-2">
    <label className="space-y-1 text-sm font-medium">最長邊
     <select aria-label="最長邊" className={button+' block w-full bg-paper dark:bg-obsidian'} value={preset} onChange={e=>{clear();setPreset(e.target.value);}}>
      <option value="2048">最多 2048 px</option><option value="1280">最多 1280 px</option><option value="keep">保留原尺寸</option>
     </select></label>
    <label className="space-y-1 text-sm font-medium">畫質
     <select aria-label="畫質" className={button+' block w-full bg-paper dark:bg-obsidian'} value={quality} onChange={e=>{clear();setQuality(e.target.value);}}>
      <option value="standard">標準</option><option value="small">更小檔案</option>
     </select></label>
   </div>
   <div className="flex flex-wrap gap-2"><button type="button" className={primary} disabled={!file||busy} onClick={compress}>產生 JPG</button>{busy&&<button type="button" className={button} onClick={()=>{clear();setNotice('已取消。');}}>取消</button>}</div>
   <p role="status" className={muted}>{busy?'正在處理圖片…':notice}</p>
   {error&&<p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
  </div>
  {result&&<section className={pane} aria-label="壓縮結果">
   <dl className="grid gap-2 text-sm sm:grid-cols-2">
    <div><dt className="font-semibold">原圖</dt><dd>{dims(result.original)}・{fileSize(file.size)}</dd></div>
    <div><dt className="font-semibold">新 JPG</dt><dd>{dims(result.size)}・{fileSize(result.blob.size)}</dd></div>
   </dl>
   <img src={result.url} alt="輸出圖片預覽" className="mx-auto max-h-96 max-w-full rounded-md object-contain"/>
   {result.usable&&<a href={result.url} download="kdl-compressed.jpg" className={button}><Download size={16} aria-hidden="true"/>下載 JPG</a>}
  </section>}
 </section>;
}
