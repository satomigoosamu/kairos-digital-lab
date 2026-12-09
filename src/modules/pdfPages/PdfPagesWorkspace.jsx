import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Download } from 'lucide-react';
import PdfPagePreview from './PdfPagePreview';
import PdfReorderControls from './PdfReorderControls';
import {moveOriginalPage,originalPageOrder} from './pageOrder.mjs';
import { PDF_PAGE_LIMITS, PdfPagesError, parsePdfRanges, parseRotationSelection, validatePdfBatch } from './pdfPages.mjs';

const secondary = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-300 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-40 dark:border-zinc-700';
const primary = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-charcoal px-4 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-40 dark:bg-gold dark:text-charcoal';
const panel = 'min-w-0 space-y-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-obsidian-surface sm:p-4';
const muted = 'text-sm text-slateink dark:text-zinc-400';
const modes = [['merge','合併 PDF'],['extract','擷取頁面'],['rotate','旋轉頁面'],['delete','刪除頁面'],['number','加頁碼'],['reorder','重排頁面']];
const actions = {merge:'合併',extract:'擷取',rotate:'旋轉',delete:'產生新版 PDF',number:'加上頁碼',reorder:'產生重排 PDF'};
const names = {merge:'merged.pdf',extract:'pages.pdf',rotate:'rotated.pdf',delete:'pages-removed.pdf',number:'numbered.pdf',reorder:'reordered.pdf'};

export default function PdfPagesWorkspace({ onBack }) {
  const title = useRef(null);
  const active = useRef(null);
  const fileBatch=useRef(0);
  const [mode, setMode] = useState('merge');
  const [entries, setEntries] = useState([]);
  const [ranges, setRanges] = useState('');
  const [allPages, setAllPages] = useState(false);
  const [rotation, setRotation] = useState(90);
  const [pageOrder,setPageOrder]=useState([]);
  const orderChanged=pageOrder.some((page,index)=>page!==index+1);
  const [startNumber, setStartNumber] = useState('1');
  const needsRanges = mode === 'extract' || mode === 'delete' || (mode === 'rotate' && !allPages);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [previewOpen,setPreviewOpen] = useState(false);
  const [error, setError] = useState('');
  const [selectionMessage, setSelectionMessage] = useState('');

  useEffect(() => {
    title.current?.focus();
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, []);

  function clearResult() {
    active.current?.abort();
    active.current = null;
    setResult(null);
    setError('');
    setSelectionMessage('');
    setBusy(false);
  }

  function addPreviewPage(page, count) {
    if (!needsRanges) return;
    try {
      if (ranges.trim()) {
        const indexes = mode === 'rotate'
          ? parseRotationSelection({ allPages: false, ranges, rotation }, count)
          : new Set(parsePdfRanges(ranges, count));
        if (indexes.has(page - 1)) {
          setSelectionMessage(`第 ${page} 頁已在清單中。`);
          return;
        }
      }
      const next = ranges.trim() ? `${ranges.trimEnd()}, ${page}` : String(page);
      if (next.length > 800) {
        setSelectionMessage('頁碼清單已達長度上限，請縮短後再加入。');
        return;
      }
      clearResult();
      setRanges(next);
      setSelectionMessage(mode === 'delete' ? `已標記刪除第 ${page} 頁。` : `已加入第 ${page} 頁。`);
    } catch (error) {
      if (!(error instanceof PdfPagesError)) throw error;
      setSelectionMessage(`先修正頁碼：${error.message}`);
    }
  }

  function changeMode(value) {
    clearResult();
    setMode(value);
    setEntries([]);
    setPreviewOpen(false);
    setRanges('');
    setAllPages(false);
    setRotation(90);
    setStartNumber('1');
    setPageOrder([]);
  }

  function chooseFiles(event) {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = '';
    if (!files.length) return;
    clearResult();
    setEntries([]);
    setPreviewOpen(false);
    setPageOrder([]);
    if (mode === 'delete') setRanges('');
    if (files.length > PDF_PAGE_LIMITS.files) {
      setError('一次最多處理 6 份 PDF。');
      return;
    }
    try {
      // Stage one file in merge mode; don't start processing until at least two are chosen.
      validatePdfBatch(files, mode === 'merge' && files.length === 1 ? 'extract' : mode);
      const batch=++fileBatch.current;
      setEntries(files.map((file, index) => ({ file, id:`${batch}-${index}` })));
      if(mode==='reorder')setPreviewOpen(true);
    } catch (error) {
      setError(error.message);
    }
  }

  function move(index, offset) {
    clearResult();
    setEntries(current => {
      const target = index + offset;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function processFiles() {
    clearResult();
    const request = new AbortController();
    active.current = request;
    setBusy(true);
    try {
      const { processPdfPages } = await import('./processPdfPages.mjs');
      if (request.signal.aborted) return;
      const next = await processPdfPages(entries.map(({ file }) => file), { mode, ranges, allPages, rotation, startNumber, pageOrder, signal: request.signal });
      if (active.current === request) setResult(next);
    } catch (error) {
      if (active.current === request) setError(error instanceof PdfPagesError ? error.message : '無法產生 PDF，請確認原檔或減少頁數後再試。');
    } finally {
      if (active.current === request) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([result.bytes], { type: 'application/pdf' }));
    const button = document.createElement('a');
    button.href = url;
    button.download = names[mode];
    document.body.append(button);
    try { button.click(); } finally {
      button.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  return <section aria-labelledby="kdl-pdf-pages-title" className="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6">
    <button type="button" onClick={onBack} className={secondary}><ArrowLeft size={16} aria-hidden="true" />返回模組中心</button>
    <header>
      <h1 id="kdl-pdf-pages-title" tabIndex={-1} ref={title} className="text-xl font-bold">PDF 頁面整理</h1>
      <p className={'mt-1 ' + muted}>檔案只在這台裝置處理，不會上傳。</p>
    </header>
    <div role="group" aria-label="PDF 頁面工具" className="flex flex-wrap gap-2">
      {modes.map(([value, label]) => <button key={value} type="button" aria-pressed={mode === value} onClick={() => { if (mode !== value) changeMode(value); }} className={secondary + ' aria-pressed:border-gold aria-pressed:bg-gold/15 aria-pressed:font-semibold'}>{label}</button>)}
    </div>
    <div className={panel}>
      <div className="relative inline-flex min-h-11 items-center rounded-lg border border-zinc-300 px-3 text-sm font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-gold dark:border-zinc-700">
        <label htmlFor="kdl-pdf-page-files">{mode === 'merge' ? '選擇要合併的 PDF' : '選擇 PDF'}</label>
        <input key={mode} id="kdl-pdf-page-files" type="file" accept=".pdf,application/pdf" multiple={mode === 'merge'} aria-describedby="kdl-pdf-pages-limits" onChange={chooseFiles} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
      </div>
      <p id="kdl-pdf-pages-limits" className={muted}>{mode === 'merge' ? '一次選 2–6 份，每份 10 MiB，合計 24 MiB、100 頁。' : '上限 10 MiB、100 頁。'}</p>
      {entries.length > 0 && <ol aria-label={mode === 'merge' ? '合併順序' : '已選檔案'} className="divide-y divide-zinc-200 dark:divide-zinc-700">
        {entries.map(({ file, id }, index) => <li className="flex items-center justify-between gap-2 py-1 text-sm" key={id}>
          <span className="min-w-0 break-words">{mode === 'merge' ? `${index + 1}. ` : ''}{file.name}</span>
          {mode === 'merge' && <div className="flex shrink-0 gap-1">
            <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className={secondary} aria-label={`上移 ${file.name}`}><ArrowUp size={16} aria-hidden="true" /></button>
            <button type="button" onClick={() => move(index, 1)} disabled={index === entries.length - 1} className={secondary} aria-label={`下移 ${file.name}`}><ArrowDown size={16} aria-hidden="true" /></button>
          </div>}
        </li>)}
      </ol>}
      {mode !== 'merge' && entries.length === 1 && <>
        <button type="button" className={secondary} aria-expanded={previewOpen}
          onClick={()=>{setSelectionMessage('');setPreviewOpen(value=>!value);}}>{previewOpen?'收起原檔預覽':'預覽原檔'}</button>
        {previewOpen&&<PdfPagePreview key={entries[0].id} file={entries[0].file} buttonClass={secondary}
          deleteMode={mode==='delete'} onAddPage={needsRanges?addPreviewPage:undefined} selectionMessage={selectionMessage}
          renderControls={mode==='reorder'?(page,count,ready)=>{
            const order=pageOrder.length===count?pageOrder:originalPageOrder(count);
            return <PdfReorderControls key={page} originalPage={page} order={order} ready={ready} buttonClass={secondary}
              onMove={position=>{
                const next=moveOriginalPage(order,page,position);
                clearResult();
                setPageOrder(next);
                setSelectionMessage(`已將原第 ${page} 頁移到第 ${position} 位。`);
              }}/>;
          }:undefined}/>}
        {mode==='reorder'&&<p className={muted}>可逐頁調整。新檔會保留所有頁面，原檔不變。</p>}
        {mode==='reorder'&&orderChanged&&<div className="space-y-2">
          <details className="rounded-lg border border-zinc-200 p-2.5 text-sm dark:border-zinc-700">
            <summary className="cursor-pointer font-semibold">查看新頁序</summary>
            <ol className="mt-2 grid max-h-60 grid-cols-2 gap-x-2 gap-y-1 overflow-auto sm:grid-cols-3" aria-label="新頁序">
              {pageOrder.map((page,index)=><li key={page}>第 {index+1} 位：原第 {page} 頁</li>)}
            </ol>
          </details>
          <button type="button" className={secondary} onClick={()=>{clearResult();setPageOrder([]);setSelectionMessage('已恢復原本頁序。');}}>恢復原順序</button>
        </div>}

      </>}
      {mode === 'rotate' && <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">旋轉範圍</legend>
        <div className="flex flex-wrap gap-2">
          {[[false,'指定頁面'],[true,'全部頁面']].map(([value, label]) => <label className={secondary + ' cursor-pointer has-[:checked]:border-gold has-[:checked]:font-semibold'} key={label}>
            <input type="radio" name="pdf-rotation-scope" className="accent-gold" checked={allPages === value} onChange={() => { clearResult(); setAllPages(value); }} />{label}
          </label>)}
        </div>
      </fieldset>}
      {needsRanges && <div className="space-y-1.5">
        <label htmlFor="kdl-pdf-page-ranges" className="block text-sm font-semibold">{mode === 'delete' ? '要刪除的頁碼' : '頁碼'}</label>
        <input id="kdl-pdf-page-ranges" value={ranges} maxLength={800} placeholder="例如 1, 3-5" aria-describedby="kdl-pdf-range-help" onChange={event => { clearResult(); setRanges(event.currentTarget.value); }} className="block min-h-11 w-full rounded-lg border border-zinc-300 bg-paper px-2.5 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian" />
        <p id="kdl-pdf-range-help" className={muted}>{mode === 'rotate' ? '只轉指定頁，原頁序不變。' : mode === 'delete' ? '保留其他頁的原順序，不會修改原檔。' : '按輸入順序輸出，不接受重複頁。'}</p>
      </div>}
      {mode === 'rotate' && <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">方向</legend>
        <div className="flex flex-wrap gap-2">
          {[[90,'向右 90°'],[-90,'向左 90°'],[180,'轉 180°']].map(([value, label]) => <label className={secondary + ' cursor-pointer has-[:checked]:border-gold has-[:checked]:font-semibold'} key={label}>
            <input type="radio" name="pdf-rotation-angle" className="accent-gold" checked={rotation === value} onChange={() => { clearResult(); setRotation(value); }} />{label}
          </label>)}
        </div>
      </fieldset>}
      {mode === 'number' && <div className="space-y-1.5">
        <label htmlFor="kdl-pdf-start-number" className="block text-sm font-semibold">起始頁碼</label>
        <input id="kdl-pdf-start-number" type="text" inputMode="numeric" maxLength={4} value={startNumber} aria-describedby="kdl-pdf-number-help" onChange={e=>{clearResult();setStartNumber(e.currentTarget.value);}} className="block min-h-11 w-28 rounded-lg border border-zinc-300 bg-paper px-2.5 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian" />
        <p id="kdl-pdf-number-help" className={muted}>頁碼會蓋在每頁的底部中央。請先確認有留白。原檔不變。</p>
      </div>}
      <p className={muted}>新檔不保留書籤、簽章、表單、連結、註解與文件標籤。不能用來遮蔽敏感資料。</p>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={primary} disabled={busy || entries.length < (mode === 'merge' ? 2 : 1) || (needsRanges && !ranges.trim()) || (mode === 'number' && !startNumber.trim()) || (mode === 'reorder' && !orderChanged)} onClick={processFiles}>{actions[mode]}</button>
        {busy && <button type="button" className={secondary} onClick={clearResult}>取消</button>}
      </div>
      <p role="status" className={muted}>{busy ? '正在處理 PDF…' : result ? (mode === 'rotate' ? `已旋轉 ${result.rotatedCount} 頁，共 ${result.pageCount} 頁。` : mode === 'delete' ? `已刪除 ${result.removedCount} 頁，剩 ${result.pageCount} 頁。` : mode === 'number' ? `已加上 ${result.pageCount} 頁的頁碼。` : mode === 'reorder' ? `已重排 ${result.pageCount} 頁。` : `完成，共 ${result.pageCount} 頁。`) : ''}</p>
      {result && <button type="button" className={secondary} onClick={download}><Download size={16} aria-hidden="true" />下載 PDF</button>}
    </div>
  </section>;
}
