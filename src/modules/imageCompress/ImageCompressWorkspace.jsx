import React,{useEffect,useId,useRef,useState} from 'react';
import {ArrowLeft,ChevronDown,Download} from 'lucide-react';
import {countDownload,updateCoffee} from '../coffee/coffee.mjs';
import {fileSize,imageResult,MAX_BYTES} from './imageCompress.mjs';
const button='inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-zinc-300 px-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-50 dark:border-zinc-700';
const selectClass='block min-h-11 w-full appearance-none rounded-lg border border-zinc-300 bg-paper py-1 pl-3 pr-8 text-base text-charcoal focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold [color-scheme:light] dark:border-zinc-700 dark:bg-obsidian dark:text-zinc-100 dark:[color-scheme:dark]';
function ImageSelect({label,children,...props}){
 return <label className="block space-y-1 text-sm font-medium">{label}
  <span className="relative block">
   <select aria-label={label} className={selectClass} {...props}>{children}</select>
   <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"/>
  </span>
 </label>;
}
const primary=button+' border-transparent bg-charcoal text-white dark:bg-gold dark:text-charcoal';
const pane='space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-obsidian-surface';
const muted='text-sm text-slateink dark:text-zinc-400';
export default function ImageCompressWorkspace({onBack,coffeeBlocked=true,onFindCoffee}){
 const id=useId(),title=useRef(null),active=useRef(null),preview=useRef(null);
 const [file,setFile]=useState(null),[preset,setPreset]=useState('2048'),[quality,setQuality]=useState('standard'),[format,setFormat]=useState('jpg');
 const formatLabel=format.toUpperCase();
 const counted=useRef(null),downloadLink=useRef(null),coffeeGuard=useRef(coffeeBlocked);
 const [offerUrl,setOfferUrl]=useState(null);
 useEffect(()=>{coffeeGuard.current=coffeeBlocked; if(coffeeBlocked)setOfferUrl(null);},[coffeeBlocked]);
 async function countExport(url){
  if(!onFindCoffee||counted.current===url)return;
  counted.current=url;
  const offer=await updateCoffee(s=>preview.current===url?countDownload(s,Date.now(),coffeeGuard.current):{state:s,offer:false});
  if(offer&&preview.current===url&&!coffeeGuard.current)setOfferUrl(url);
 }
 const [result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{
  title.current?.focus();
  return ()=>{active.current?.abort();if(preview.current)URL.revokeObjectURL(preview.current);preview.current=null;};
 },[]);
 function dismissCoffee(){setOfferUrl(null);downloadLink.current?.focus();}
 function clear(){
  setOfferUrl(null);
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
   const next=await renderCompressedImage(file,preset,quality,request.signal,format);
   if(active.current!==request)return;
   const {smaller,converted,usable}=imageResult(next.sourceType,next.blob.type,file.size,next.blob.size,next.size.changed);
   const url=URL.createObjectURL(next.blob);preview.current=url;
   setResult({...next,url,smaller,usable});
   setNotice(smaller?`已產生較小的 ${formatLabel}。`:converted?`已轉成 ${formatLabel}，檔案沒有變小。`:next.size.changed?'尺寸已縮小，但檔案沒有變小。':'檔案沒有變小，建議保留原檔。');
  }catch(e){if(active.current===request)setError(e?.message||'無法處理這張圖片。');}
  finally{if(active.current===request){active.current=null;setBusy(false);}}
 }
 const dims=({width,height})=>`${width} × ${height} px`;
 return <section aria-labelledby={id+'-title'} className="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:px-6">
  <button type="button" className={button} onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/>返回模組中心</button>
  <header><h1 id={id+'-title'} ref={title} tabIndex={-1} className="text-xl font-bold">圖片壓縮與縮尺寸</h1>
  <p className={muted}>轉換 JPG、PNG，或縮小圖片。原檔不變，也不會上傳。</p></header>
  <div className={pane}>
   <div className="relative inline-flex min-h-11 items-center rounded-lg border border-zinc-300 px-3 text-sm font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-gold dark:border-zinc-700">
    <label htmlFor={id+'-file'}>選擇圖片</label><input id={id+'-file'} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={choose}/>
   </div>
   <p className={muted}>每次一張、10 MiB 以內。</p>
   {file&&<p className={muted+' break-all'}>{file.name}・{fileSize(file.size)}</p>}
   <div className="grid gap-3 sm:grid-cols-3">
    <ImageSelect label="輸出格式" value={format} onChange={e=>{clear();setFormat(e.target.value);}}>
      <option value="jpg">JPG</option><option value="png">PNG</option>
     </ImageSelect>
    <ImageSelect label="最長邊" value={preset} onChange={e=>{clear();setPreset(e.target.value);}}>
      <option value="2048">最多 2048 px</option><option value="1280">最多 1280 px</option><option value="keep">保留原尺寸</option>
     </ImageSelect>
    {format==='jpg'&&<ImageSelect label="畫質" value={quality} onChange={e=>{clear();setQuality(e.target.value);}}>
      <option value="standard">標準</option><option value="small">更小檔案</option>
     </ImageSelect>}
   </div>
   <p className={muted}>{format==='jpg'?'透明處會變成白底。':'PNG 可保留透明背景，檔案可能變大。'}</p>
   <div className="flex flex-wrap gap-2"><button type="button" className={primary} disabled={!file||busy} onClick={compress}>產生 {formatLabel}</button>{busy&&<button type="button" className={button} onClick={()=>{clear();setNotice('已取消。');}}>取消</button>}</div>
   <p role="status" className={muted}>{busy?'正在處理圖片…':notice}</p>
   {error&&<p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
  </div>
  {result&&<section className={pane} aria-label="壓縮結果">
   <dl className="grid gap-2 text-sm sm:grid-cols-2">
    <div><dt className="font-semibold">原圖</dt><dd>{dims(result.original)}・{fileSize(file.size)}</dd></div>
    <div><dt className="font-semibold">新 {formatLabel}</dt><dd>{dims(result.size)}・{fileSize(result.blob.size)}</dd></div>
   </dl>
   <img src={result.url} alt="輸出圖片預覽" className="mx-auto max-h-96 max-w-full rounded-md object-contain"/>
   {result.usable&&<a ref={downloadLink} href={result.url} onClick={()=>void countExport(result.url)} download={`kdl-image.${format}`} className={button}><Download size={16} aria-hidden="true"/>下載 {formatLabel}</a>}
   {offerUrl===result.url&&!coffeeBlocked&&<aside aria-label="支持 KDL" className="space-y-1 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
    <p className={muted}>如果 KDL 幫你省了時間，歡迎請作者喝杯咖啡。</p>
    <div className="flex flex-wrap gap-x-1">
     <button type="button" className="min-h-11 rounded-md px-2 text-sm font-semibold underline underline-offset-4 focus-visible:outline focus-visible:outline-gold" onClick={()=>{setOfferUrl(null);onFindCoffee();}}>前往頁尾贊助</button>
     <button type="button" className="min-h-11 rounded-md px-2 text-sm focus-visible:outline focus-visible:outline-gold" onClick={dismissCoffee}>稍後</button>
     <button type="button" className="min-h-11 rounded-md px-2 text-sm focus-visible:outline focus-visible:outline-gold" onClick={()=>{dismissCoffee();void updateCoffee(s=>({state:{...s,optOut:true},offer:false}));}}>不再顯示</button>
    </div>
   </aside>}
  </section>}
 </section>;
}
