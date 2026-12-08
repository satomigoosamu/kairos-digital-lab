import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,Download} from 'lucide-react';
import {PdfRasterError,validateFile} from '../pdfImage/pdfRasterLimits.mjs';
import {formatFileSize} from './compressRules.mjs';

const focus='focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold';
const secondary='inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-300 px-3 text-sm dark:border-zinc-700 '+focus;
const primary='inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-charcoal px-4 text-sm font-semibold text-white disabled:opacity-45 dark:bg-gold dark:text-charcoal '+focus;
const panel='min-w-0 space-y-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-obsidian-surface sm:p-4';
const muted='text-sm text-slateink dark:text-zinc-400';

export default function PdfCompressWorkspace({onBack}) {
  const title=useRef(null), active=useRef(null), link=useRef(null);
  const [file,setFile]=useState(null),[quality,setQuality]=useState('normal');
  const [error,setError]=useState(''),[progress,setProgress]=useState(''),[result,setResult]=useState(null);
  function cleanup(){
    active.current?.abort();active.current=null;
    if(link.current)URL.revokeObjectURL(link.current);
    link.current=null;
  }
  useEffect(()=>{title.current?.focus();return cleanup;},[]);
  function reset(){
    cleanup();setError('');setProgress('');setResult(null);
  }
  function choose(event){
    const selected=event.currentTarget.files?.[0];
    event.currentTarget.value='';
    if(!selected)return;
    reset();setFile(null);
    try{
      validateFile(selected);
      setFile(selected);
    }catch(e){setError(e.message);}
  }
  async function start(){
    reset();
    const job=new AbortController();active.current=job;
    setProgress('正在開啟 PDF…');
    try{
      const {compressScan}=await import('./compressScan.js');
      job.signal.throwIfAborted();
      const next=await compressScan(file,quality,job.signal,(step,current,total)=>{
        if(active.current===job)setProgress(`正在${step}第 ${current} / ${total} 頁…`);
      });
      if(active.current!==job)return;
      if(next.smaller)link.current=URL.createObjectURL(new Blob([next.bytes],{type:'application/pdf'}));
      setResult({smaller:next.smaller,savedPercent:next.savedPercent,size:next.bytes?.byteLength,pageCount:next.pageCount,url:link.current});
    }catch(e){
      if(active.current===job)setError(e instanceof PdfRasterError?e.message:'無法壓縮這份 PDF，請確認原檔可開啟，或分批再試。');
    }finally{
      if(active.current===job){active.current=null;setProgress('');}
    }
  }
  return <section aria-labelledby="kdl-pdf-compress-title" className="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:px-6">
    <button type="button" className={secondary} onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/>返回模組中心</button>
    <header>
      <h1 id="kdl-pdf-compress-title" ref={title} tabIndex={-1} className="text-xl font-bold">PDF 壓縮</h1>
      <p className={'mt-1 '+muted}>掃描版 PDF 適用。檔案不上傳，原檔不變。</p>
    </header>
    <div className={panel}>
      <div className="relative inline-flex min-h-11 items-center rounded-lg border border-zinc-300 px-3 text-sm font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-gold dark:border-zinc-700">
        <label htmlFor="kdl-compress-file">選擇 PDF</label>
        <input id="kdl-compress-file" type="file" accept=".pdf,application/pdf" aria-describedby="kdl-compress-help"
          onChange={choose} className="absolute inset-0 h-full w-full cursor-pointer opacity-0"/>
      </div>
      <p id="kdl-compress-help" className={muted}>上限 10 MiB、40 頁。有可選取文字、表單或簽章的 PDF 不適用。</p>
      {file&&<p className="break-all text-sm"><span className="font-semibold">{file.name}</span> <span className={muted}>· {formatFileSize(file.size)}</span></p>}
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">壓縮程度</legend>
        <div className="flex flex-wrap gap-2">
          {[['normal','標準'],['small','更小']].map(([key,label])=><label key={key} className={secondary+' cursor-pointer has-[:checked]:border-gold has-[:checked]:font-semibold'}>
            <input type="radio" name="pdf-compress-strength" value={key} checked={quality===key}
              className={'accent-gold '+focus} onChange={()=>{reset();setQuality(key);}}/>{label}
          </label>)}
        </div>
      </fieldset>
      <p className={muted}>壓縮會降低畫質，下載後請確認小字仍清楚。</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} disabled={!file||!!progress} onClick={start}>壓縮</button>
        {progress&&<button type="button" className={secondary} onClick={reset}>取消</button>}
      </div>
      <p role="status" className={muted}>{progress || (result?(result.smaller?'壓縮完成。':'壓縮後沒有變小，請保留原檔。'):'')}</p>
      {error&&<p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    </div>
    {result?.smaller&&<section className={panel} aria-labelledby="kdl-compress-result">
      <h2 id="kdl-compress-result" className="font-semibold">壓縮結果</h2>
      <dl className="grid grid-cols-2 gap-3">
        {[['原檔',formatFileSize(file.size)],['壓縮後',formatFileSize(result.size)]].map(([text,size])=>
          <div key={text} className="min-w-0"><dt className={muted}>{text}</dt><dd className="break-words font-mono font-semibold">{size}</dd></div>)}
      </dl>
      <p className={muted}>縮小 {result.savedPercent===0?'不到 0.01%':`${result.savedPercent}%`} · {result.pageCount} 頁</p>
      <a className={secondary} href={result.url} download="compressed.pdf"><Download size={16} aria-hidden="true"/>下載壓縮版</a>
    </section>}
  </section>;
}
