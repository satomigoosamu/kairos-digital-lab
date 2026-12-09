import React,{useEffect,useState} from 'react';
import { ChevronDown } from 'lucide-react';
import { PdfRasterError } from '../pdfImage/pdfRasterLimits.mjs';

const muted='text-sm text-slateink dark:text-zinc-400';

export default function PdfPagePreview({file,onAddPage,selectionMessage,buttonClass,deleteMode=false,renderControls}) {
  const [source,setSource]=useState(null),[page,setPage]=useState(1);
  const [image,setImage]=useState(null),[error,setError]=useState('');
  const [rendering,setRendering]=useState(false);

  useEffect(()=>{
    const request=new AbortController();
    let opened;
    (async()=>{
      try{
        const api=await import('../pdfImage/rasterPdfPage.js');
        request.signal.throwIfAborted();
        opened=await api.openRasterDocument(file,request.signal);
        if(request.signal.aborted){await opened.close();return;}
        setSource({...opened,render:api.rasterPdfPage});
      }catch(e){
        if(!request.signal.aborted)setError(e instanceof PdfRasterError?e.message:'無法開啟這份 PDF 的預覽。');
      }
    })();
    return ()=>{request.abort();void opened?.close();};
  },[file]);

  useEffect(()=>{
    if(!source)return;
    const request=new AbortController();
    let url;
    setRendering(true);
    setImage(null);
    setError('');
    (async()=>{
      try{
        const result=await source.render(source.pdf,page,'jpg',request.signal);
        if(request.signal.aborted)return;
        url=URL.createObjectURL(result.blob);
        setImage({url,page});
      }catch(e){
        if(!request.signal.aborted)setError('這一頁無法預覽，請換頁再試。');
      }finally{
        if(!request.signal.aborted)setRendering(false);
      }
    })();
    return ()=>{request.abort();if(url)URL.revokeObjectURL(url);};
  },[source,page]);

  return <section className="space-y-2 border-t border-zinc-200 pt-3 dark:border-zinc-700" aria-labelledby="kdl-page-preview-heading">
    <h2 id="kdl-page-preview-heading" className="sr-only">原檔預覽</h2>
    {source&&<div className="flex flex-wrap items-center gap-2">
      <label htmlFor="kdl-page-preview-number" className="text-sm font-semibold">預覽頁碼</label>
      <span className="relative">
        <select id="kdl-page-preview-number" value={page} onChange={e=>setPage(Number(e.target.value))}
          className="min-h-11 appearance-none rounded-lg border border-zinc-300 bg-paper pl-3 pr-8 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian dark:text-white">
          {Array.from({length:source.pdf.numPages},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" aria-hidden="true"/>
      </span>
      <span className={muted}>共 {source.pdf.numPages} 頁</span>
      {onAddPage&&<button type="button" className={buttonClass} disabled={image?.page!==page}
        aria-controls="kdl-pdf-page-ranges" onClick={()=>onAddPage(page,source.pdf.numPages)}>{deleteMode ? `標記刪除第 ${page} 頁` : `加入第 ${page} 頁`}</button>}
    </div>}
    {source&&renderControls?.(page,source.pdf.numPages,image?.page===page)}
    {(onAddPage||renderControls)&&<div role="status" className={muted}>{selectionMessage}</div>}
    {!error&&(!source||rendering)&&<p role="status" className={muted}>載入預覽…</p>}
    {error&&<p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {image?.page===page&&<img src={image.url} alt={`原檔第 ${page} 頁預覽`}
      className="mx-auto max-h-[24rem] max-w-full rounded-md border border-zinc-200 bg-white object-contain dark:border-zinc-700"/>}
  </section>;
}
