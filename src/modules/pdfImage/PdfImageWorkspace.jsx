import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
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
  function releaseImage() {
    if (imageUrl.current) URL.revokeObjectURL(imageUrl.current);
    imageUrl.current = null;
  }
  function discard() {
    opener.current?.abort(); opener.current = null;
    renderer.current?.abort(); renderer.current = null;
    openDoc.current?.close(); openDoc.current = null;
    releaseImage();
  }
  useEffect(() => { title.current?.focus(); return discard; }, []);

  function resetPreview() {
    renderer.current?.abort(); renderer.current = null;
    releaseImage();
    setResult(null); setError(''); setRendering(false);
  }
  function resetAll() {
    discard();
    setSource(null); setPage(1); setLoading(false); setRendering(false); setResult(null); setError('');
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
    if (!source) return;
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
  }, [source,page,format,retry]);

  return <section aria-labelledby="kdl-pdf-image-title" className="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6">
    <button type="button" onClick={onBack} className={secondary}><ArrowLeft size={16} aria-hidden="true" />返回模組中心</button>
    <header>
      <h1 ref={title} id="kdl-pdf-image-title" tabIndex={-1} className="text-xl font-bold">PDF 轉圖片</h1>
      <p className={'mt-1 ' + muted}>選一頁另存 PNG 或 JPG。檔案不會上傳。</p>
    </header>
    <div className="min-w-0 space-y-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-obsidian-surface sm:p-4">
      <label htmlFor="kdl-pdf-image-file" className="block text-sm font-semibold">{source ? '更換 PDF' : '選擇 PDF'}</label>
      <input id="kdl-pdf-image-file" type="file" accept=".pdf,application/pdf" onChange={choose} aria-describedby="kdl-pdf-image-limit" className={'block min-h-11 w-full min-w-0 text-sm file:mr-2 file:min-h-11 file:rounded-lg file:border file:border-zinc-400 file:bg-paper file:px-3 file:text-sm dark:file:bg-obsidian dark:file:text-white ' + focus} />
      <p id="kdl-pdf-image-limit" className={muted}>上限 10 MiB、100 頁。不支援加密檔；表單、註解不會輸出，超大的內嵌圖片可能省略。</p>
      {source && <>
        <p className="break-all text-sm">{source.name} · {source.pdf.numPages} 頁</p>
        <div className="grid max-w-sm grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="kdl-pdf-image-page" className="text-sm font-semibold">頁碼</label>
            <select id="kdl-pdf-image-page" value={page} className={selectClass} onChange={event => { resetPreview(); setPage(Number(event.target.value)); }}>
              {Array.from({length:source.pdf.numPages},(_,i) => <option key={i+1} value={i+1}>第 {i+1} 頁</option>)}
            </select>
          </div>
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
        {rendering && <button type="button" onClick={resetPreview} className={secondary}>取消預覽</button>}
        {source && !rendering && !result && <button type="button" className={secondary} onClick={() => { resetPreview(); setRetry(n => n+1); }}>重試預覽</button>}
      </div>
      <p role="status" className={muted}>{loading ? '正在開啟 PDF…' : rendering ? `正在處理第 ${page} 頁…` : result ? `${result.width} × ${result.height} 像素 · ${Math.max(1,Math.round(result.blob.size/1024))} KiB` : ''}</p>
      {result && <img src={result.url} alt={`第 ${result.page} 頁預覽`} className="mx-auto block h-auto max-w-full rounded border border-zinc-200 bg-white dark:border-zinc-700" />}
    </div>
  </section>;
}
