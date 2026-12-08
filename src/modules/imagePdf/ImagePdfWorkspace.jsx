import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Download, X } from 'lucide-react';
import { validateBatch, ImagePdfError } from './imagePdf.mjs';

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold';
const secondary = 'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-300 px-2 text-sm disabled:opacity-40 dark:border-zinc-700 ' + focus;
const primary = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-charcoal px-4 text-sm font-semibold text-white disabled:opacity-40 dark:bg-gold dark:text-charcoal ' + focus;
const muted = 'text-sm text-slateink dark:text-zinc-400';

export default function ImagePdfWorkspace({ onBack }) {
  const title = useRef(null);
  const active = useRef(null);
  const nextId = useRef(0);
  const savedUrl = useRef(null);
  const [entries, setEntries] = useState([]);
  const [paper, setPaper] = useState('portrait');
  const [result, setResult] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const [orderNote, setOrderNote] = useState('');

  function releaseOutput() {
    if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
    savedUrl.current = null;
  }
  useEffect(() => {
    title.current?.focus();
    return () => { active.current?.abort(); active.current = null; releaseOutput(); };
  }, []);
  function invalidate() {
    active.current?.abort();
    active.current = null;
    releaseOutput();
    setResult(null);
    setProgress(null);
    setError('');
    setOrderNote('');
  }
  function select(event) {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = '';
    if (!files.length) return;
    invalidate();
    setEntries([]);
    try {
      validateBatch(files);
      setEntries(files.map(file => ({ file, id: ++nextId.current })));
    } catch (error) { setError(error.message); }
  }
  function move(index, direction) {
    invalidate();
    const target = index + direction, next = [...entries];
    [next[index], next[target]] = [next[target], next[index]];
    setEntries(next);
    setOrderNote(`${next[target].file.name} 已移到第 ${target + 1} 頁。`);
  }
  async function convert() {
    invalidate();
    const request = new AbortController();
    active.current = request;
    setProgress(0);
    try {
      const { renderImagePdf } = await import('./renderImagePdf.mjs');
      const bytes = await renderImagePdf(entries.map(e => e.file), paper, request.signal, done => {
        if (active.current === request) setProgress(done);
      });
      if (active.current !== request) return;
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      savedUrl.current = url;
      setResult({ url, count: entries.length });
    } catch (error) {
      if (active.current === request) setError(error instanceof ImagePdfError ? error.message : '無法產生 PDF，請減少圖片或換檔再試。');
    } finally {
      if (active.current === request) { active.current = null; setProgress(null); }
    }
  }
  const busy = progress !== null;
  return <section aria-labelledby="kdl-image-pdf-title" className="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6">
    <button type="button" onClick={onBack} className={secondary}><ArrowLeft size={16} aria-hidden="true" />返回模組中心</button>
    <header>
      <h1 ref={title} id="kdl-image-pdf-title" tabIndex={-1} className="text-xl font-bold">圖片轉 PDF</h1>
      <p className={'mt-1 ' + muted}>一張圖一頁。圖片只在這台裝置處理，不會上傳。</p>
    </header>
    <div className="min-w-0 space-y-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-obsidian-surface sm:p-4">
      <label htmlFor="kdl-image-pdf-files" className="block text-sm font-semibold">{entries.length ? '重新選圖' : '選擇圖片'}</label>
      <input id="kdl-image-pdf-files" type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" multiple onChange={select} aria-describedby="kdl-image-pdf-limits" className={'block min-h-11 w-full min-w-0 text-sm file:mr-2 file:min-h-11 file:rounded-lg file:border file:border-zinc-400 file:bg-paper file:px-3 file:text-sm dark:file:bg-obsidian dark:file:text-white ' + focus} />
      <p id="kdl-image-pdf-limits" className={muted}>JPG、PNG 最多 12 張，每張 10 MiB，合計 32 MiB。不支援 HEIC。</p>
      {!!entries.length && <ol aria-label="PDF 頁序" className="divide-y divide-zinc-200 dark:divide-zinc-700">
        {entries.map(({ file, id }, index) => <li key={id} className="flex min-w-0 items-center justify-between gap-1 py-1 text-sm">
          <span className="min-w-0 break-all">{index + 1}. {file.name}</span>
          <div className="flex shrink-0 gap-1">
            <button type="button" className={secondary} disabled={!index} aria-label={`上移 ${file.name}`} onClick={() => move(index,-1)}><ArrowUp size={15} aria-hidden="true" /></button>
            <button type="button" className={secondary} disabled={index === entries.length - 1} aria-label={`下移 ${file.name}`} onClick={() => move(index,1)}><ArrowDown size={15} aria-hidden="true" /></button>
            <button type="button" className={secondary} aria-label={`移除 ${file.name}`} onClick={() => { invalidate(); setEntries(entries.filter(e => e.id !== id)); }}><X size={15} aria-hidden="true" /></button>
          </div>
        </li>)}
      </ol>}
      <div className="grid gap-1">
        <label htmlFor="kdl-image-pdf-paper" className="text-sm font-semibold">紙張</label>
        <select id="kdl-image-pdf-paper" value={paper} onChange={e => { invalidate(); setPaper(e.target.value); }} className={'min-h-11 w-fit rounded-lg border border-zinc-300 bg-paper px-2 text-base dark:border-zinc-700 dark:bg-obsidian ' + focus}>
          <option value="portrait">A4 直式</option><option value="landscape">A4 橫式</option>
        </select>
      </div>
      <p className={muted}>保留比例，不裁切。大圖會縮小，透明處轉白底。</p>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {result ? <a className={primary} download="images.pdf" href={result.url}><Download size={16} aria-hidden="true" />下載 PDF</a> : <button type="button" className={primary} disabled={busy || !entries.length} onClick={convert}>產生 PDF</button>}
        {busy && <button type="button" className={secondary} onClick={invalidate}>取消</button>}
      </div>
      <p role="status" className={muted}>{busy ? `處理中：${progress}／${entries.length}` : result ? `完成，共 ${result.count} 頁。` : orderNote}</p>
    </div>
  </section>;
}
