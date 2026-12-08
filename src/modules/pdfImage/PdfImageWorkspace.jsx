import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { PdfPagesError } from '../pdfPages/pdfPages.mjs';
import { convertRasterBatch, selectBatchPages } from './rasterBatch.mjs';
import { PdfRasterError, validateFile } from './pdfRasterLimits.mjs';

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold';
const secondary = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-300 px-3 text-sm dark:border-zinc-700 ' + focus;
const primary = 'inline-flex min-h-11 w-fit items-center justify-center gap-1.5 rounded-lg bg-charcoal px-4 text-sm font-semibold text-white dark:bg-gold dark:text-charcoal ' + focus;
const muted = 'text-sm text-slateink dark:text-zinc-400';
const selectClass = 'min-h-11 w-full rounded-lg border border-zinc-300 bg-paper px-2 text-base dark:border-zinc-700 dark:bg-obsidian ' + focus;

export default function PdfImageWorkspace({ onBack }) {
  const title = useRef(null), opener = useRef(null), renderer = useRef(null), openDoc = useRef(null), imageUrl = useRef(null);
  const [source, setSource] = useState(null), [page, setPage] = useState(1), [format, setFormat] = useState('png');
  const [loading, setLoading] = useState(false), [rendering, setRendering] = useState(false);
  const [result, setResult] = useState(null), [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [mode,setMode] = useState('single'), [range,setRange] = useState('');
  const [batch,setBatch] = useState([]), [batchJob,setBatchJob] = useState(null);
  const [saving,setSaving] = useState(false), [shareNote,setShareNote] = useState('');
  const batchUrls = useRef([]);
  const saveJob = useRef(null);
  const share = useMemo(() => {
    if (!batch.length || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return null;
    try {
      const files = batch.map(item => new File([item.blob],item.name,{type:item.blob.type}));
      return navigator.canShare({ files }) ? { files } : null;
    } catch { return null; }
  },[batch]);
  function releaseBatch() {
    for(const url of batchUrls.current) URL.revokeObjectURL(url);
    batchUrls.current = [];
    saveJob.current = null;
  }
  function resetBatch() {
    releaseBatch();
    setBatch([]);setBatchJob(null);setSaving(false);setShareNote('');
  }
  function releaseImage() {
    if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    imageUrl.current = null;
  }
  function discard() {
    opener.current?.abort(); opener.current = null;
    renderer.current?.abort(); renderer.current = null;
    openDoc.current?.close(); openDoc.current = null;
    releaseImage(); releaseBatch();
  }
  useEffect(() => { title.current?.focus(); return discard; }, []);

  function resetPreview() {
    renderer.current?.abort(); renderer.current = null;
    releaseImage();
    setResult(null); setError(''); setRendering(false); resetBatch();
  }
  function resetAll() {
    discard();
    setSource(null); setPage(1); setLoading(false); setRendering(false); setResult(null); setError('');
    resetBatch(); setRange('');
  }

  async function choose(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    resetAll();
    const request = new AbortController(); opener.current=request; setLoading(true);
    try {
      validateFile(file);
      const { openRasterDocument } = await import('./rasterPdfPage.js');
      request.signal.throwIfAborted();
      const opened = await openRasterDocument(file,request.signal);
      if (opener.current !== request) { opened.close(); return; }
      openDoc.current = opened;
      setSource({ ...opened, name:file.name });
    } catch(error) {
      if (opener.current === request) setError(error instanceof PdfRasterError ? error.message : '無法開啟 PDF，請換檔再試。');
    } finally {
      if (opener.current === request) { opener.current=null; setLoading(false); }
    }
  }
  useEffect(() => {
    if (!source || mode !== 'single') return;
    const request = new AbortController();
    renderer.current = request;
    setRendering(true);
    async function run() {
      try {
        const { rasterPdfPage } = await import('./rasterPdfPage.js');
        const output = await rasterPdfPage(source.pdf,page,format,request.signal);
        if (renderer.current !== request) return;
        releaseImage();
        const url = URL.createObjectURL(output.blob);
        imageUrl.current=url; setResult({ ...output, url, page, format });
      } catch(error) {
        if (renderer.current === request) setError(error instanceof PdfRasterError ? error.message : '這頁無法預覽，請試其他頁。');
      } finally {
        if (renderer.current === request) { renderer.current=null; setRendering(false); }
      }
    }
    run();
    return () => request.abort();
  }, [source,page,format,retry,mode]);

  async function runBatch() {
    if (!source || batchJob || mode === 'single') return;
    resetPreview();
    let pages;
    try { pages = selectBatchPages(mode,range.trim(),source.pdf.numPages); }
    catch(error) { setError(error instanceof PdfPagesError || error instanceof PdfRasterError ? error.message : '請檢查頁碼。'); return; }
    const request=new AbortController();
    renderer.current=request;
    setBatchJob({done:0,total:pages.length});
    const completed=[];
    let currentPage;
    try {
      const { rasterPdfPage } = await import('./rasterPdfPage.js');
      const status=await convertRasterBatch(pages,number=>{
        currentPage=number;
        return rasterPdfPage(source.pdf,number,format,request.signal);
      },request.signal,item=>{
        if(renderer.current!==request)return;
        const url=URL.createObjectURL(item.blob);
        batchUrls.current.push(url);
        completed.push({...item,url,name:`page-${String(item.page).padStart(3,'0')}.${format}`});
        setBatchJob({done:completed.length,total:pages.length});
      });
      if(renderer.current!==request)return;
      setBatch(completed);
      if(status.nextPage!==null) setError(`已轉 ${status.completed} 頁。這批圖片超過 64 MiB，請先儲存，再從第 ${status.nextPage} 頁分批轉。`);
    } catch(error) {
      if(renderer.current===request){
        setBatch(completed);
        setError(`第 ${currentPage??pages[0]} 頁未完成。${error instanceof PdfRasterError ? error.message : '請換頁或改選 JPG 後再試。'}`);
      }
    } finally {
      if(renderer.current===request){renderer.current=null;setBatchJob(null);}
    }
  }

  async function saveTogether() {
    if(!share || saveJob.current)return;
    const id={};saveJob.current=id;setSaving(true);setShareNote('');
    try {
      // Must invoke the share sheet directly from the person's button press.
      await navigator.share(share);
      if(saveJob.current===id)setShareNote('已交給系統選單。若沒有儲存，可再開一次或逐張下載。');
    } catch(error) {
      if(saveJob.current===id)setShareNote(error?.name==='AbortError'?'已關閉系統選單，圖片仍在下方。':'系統無法一次儲存這批圖片，請逐張下載。');
    } finally {
      if(saveJob.current===id){saveJob.current=null;setSaving(false);}
    }
  }

  return <section aria-labelledby="kdl-pdf-image-title" className="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6">
    <button type="button" onClick={onBack} className={secondary}><ArrowLeft size={16} aria-hidden="true" />返回模組中心</button>
    <header>
      <h1 ref={title} id="kdl-pdf-image-title" tabIndex={-1} className="text-xl font-bold">PDF 轉圖片</h1>
      <p className={'mt-1 ' + muted}>選單頁、指定頁或全部頁面，另存 PNG 或 JPG。</p>
    </header>
    <div className="min-w-0 space-y-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-obsidian-surface sm:p-4">
      <label htmlFor="kdl-pdf-image-file" className="block text-sm font-semibold">{source ? '更換 PDF' : '選擇 PDF'}</label>
      <input id="kdl-pdf-image-file" type="file" accept=".pdf,application/pdf" onChange={choose} aria-describedby="kdl-pdf-image-limit" className={'block min-h-11 w-full min-w-0 text-sm file:mr-2 file:min-h-11 file:rounded-lg file:border file:border-zinc-400 file:bg-paper file:px-3 file:text-sm dark:file:bg-obsidian dark:file:text-white ' + focus} />
      <p id="kdl-pdf-image-limit" className={muted}>檔案不上傳。上限 10 MiB、100 頁。不支援加密檔；表單、註解不會輸出，超大的內嵌圖片可能省略。</p>
      {source && <>
        <p className="break-all text-sm">{source.name} · {source.pdf.numPages} 頁</p>
        <div className="grid max-w-sm grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1">
            <label htmlFor="kdl-pdf-image-mode" className="text-sm font-semibold">匯出範圍</label>
            <select id="kdl-pdf-image-mode" value={mode} className={selectClass} onChange={event => { resetPreview(); setMode(event.target.value); }}>
              <option value="single">單頁預覽</option><option value="range">指定頁碼</option><option value="all">全部頁面</option>
            </select>
          </div>
          {mode === 'single' && <div className="space-y-1">
            <label htmlFor="kdl-pdf-image-page" className="text-sm font-semibold">頁碼</label>
            <select id="kdl-pdf-image-page" value={page} className={selectClass} onChange={event => { resetPreview(); setPage(Number(event.target.value)); }}>
              {Array.from({length:source.pdf.numPages},(_,i) => <option key={i+1} value={i+1}>第 {i+1} 頁</option>)}
            </select>
          </div>}
          {mode === 'range' && <div className="space-y-1">
            <label htmlFor="kdl-pdf-image-range" className="text-sm font-semibold">頁碼範圍</label>
            <input id="kdl-pdf-image-range" maxLength={800} value={range} placeholder="例：1, 3-5" className={selectClass} onChange={event => { resetPreview(); setRange(event.target.value); }} />
          </div>}
          <div className="space-y-1">
            <label htmlFor="kdl-pdf-image-format" className="text-sm font-semibold">格式</label>
            <select id="kdl-pdf-image-format" value={format} className={selectClass} onChange={event => { resetPreview(); setFormat(event.target.value); }}>
              <option value="png">PNG</option><option value="jpg">JPG</option>
            </select>
          </div>
        </div>
      </>}
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {result && <a className={primary} download={`page-${result.page}.${result.format}`} href={result.url}><Download size={16} aria-hidden="true" />下載 {result.format.toUpperCase()}</a>}
        {loading && <button type="button" onClick={resetAll} className={secondary}>取消</button>}
        {source && mode!=='single' && !batchJob && !batch.length && <button type="button" disabled={mode==='range' && !range.trim()} onClick={runBatch} className={primary+' disabled:opacity-40'}>轉成圖片</button>}
        {batchJob && <button type="button" onClick={resetPreview} className={secondary}>取消轉換</button>}
        {rendering && <button type="button" onClick={resetPreview} className={secondary}>取消預覽</button>}
        {source && mode==='single' && !rendering && !result && <button type="button" className={secondary} onClick={() => { resetPreview(); setRetry(n => n+1); }}>重試預覽</button>}
      </div>
      <p role="status" className={muted}>{loading ? '正在開啟 PDF…' : batchJob ? `已轉 ${batchJob.done}／${batchJob.total} 頁…` : batch.length ? `${batch.length} 張圖片可下載。` : rendering ? `正在處理第 ${page} 頁…` : result ? `${result.width} × ${result.height} 像素 · ${Math.max(1,Math.round(result.blob.size/1024))} KiB` : ''}</p>
      {!!batch.length && <div className="space-y-2">
        {share ? <>
          <button type="button" onClick={saveTogether} disabled={saving} className={primary+' disabled:opacity-40'}>一次儲存這批</button>
          <p className={muted}>從系統分享選單選「儲存到檔案」或「儲存影像」。</p>
        </> : <p className={muted}>這個瀏覽器無法一次儲存這批圖片，可逐張下載。</p>}
        {shareNote && <p role="status" className={muted}>{shareNote}</p>}
        <ol aria-label="已轉出的圖片" className="divide-y divide-zinc-200 dark:divide-zinc-700">
          {batch.map(item => <li key={item.page} className="flex items-center justify-between gap-2 py-1.5 text-sm">
            <span>第 {item.page} 頁 · {Math.max(1,Math.round(item.blob.size/1024))} KiB</span>
            <a href={item.url} download={item.name} className={secondary} aria-label={`下載第 ${item.page} 頁`}>下載</a>
          </li>)}
        </ol>
      </div>}
      {result && <img src={result.url} alt={`第 ${result.page} 頁預覽`} className="mx-auto block h-auto max-w-full rounded border border-zinc-200 bg-white dark:border-zinc-700" />}
    </div>
  </section>;
}
