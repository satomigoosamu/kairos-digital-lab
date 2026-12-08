import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Download } from 'lucide-react';
import { DocumentToolError, MAX_COUNT_TEXT_UNITS, countText, validatePdfFile } from './documentTools.mjs';

const secondary = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-300 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700';
const primary = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-charcoal px-4 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:bg-gold dark:text-charcoal';
const panel = 'min-w-0 space-y-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-obsidian-surface sm:p-4';
const area = 'block w-full rounded-lg border border-zinc-300 bg-paper p-2.5 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian';
const muted = 'text-sm text-slateink dark:text-zinc-400';

export default function DocumentToolsWorkspace({ onBack }) {
  const title = useRef(null);
  const activeRead = useRef(null);
  const [mode, setMode] = useState('pdf');
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const stats = useMemo(() => countText(text), [text]);

  useEffect(() => {
    title.current?.focus();
    return () => {
      activeRead.current?.abort();
      activeRead.current = null;
    };
  }, []);

  function resetPdf() {
    activeRead.current?.abort();
    activeRead.current = null;
    setResult(null);
    setError('');
    setBusy(false);
  }

  async function selectFile(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    resetPdf();
    try {
      validatePdfFile(file);
    } catch (error) {
      setError(error.message);
      return;
    }
    const request = new AbortController();
    activeRead.current = request;
    setBusy(true);
    try {
      const { readPdfText } = await import('./pdfText.js');
      if (request.signal.aborted) return;
      const extracted = await readPdfText(file, request.signal);
      if (activeRead.current === request) setResult(extracted);
    } catch (error) {
      if (activeRead.current !== request) return;
      setError(error instanceof DocumentToolError ? error.message : error?.name === 'PasswordException'
        ? '這份 PDF 有密碼保護。請先在自己的裝置上解鎖。'
        : '讀取失敗。請確認 PDF 能正常開啟，再試一次。');
    } finally {
      if (activeRead.current === request) {
        activeRead.current = null;
        setBusy(false);
      }
    }
  }

  function downloadText() {
    const url = URL.createObjectURL(new Blob([result.text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pdf-text.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <section aria-labelledby="kdl-doc-title" className="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6">
    <button type="button" onClick={onBack} className={secondary}><ArrowLeft size={16} aria-hidden="true" />返回模組中心</button>
    <header>
      <h1 id="kdl-doc-title" tabIndex={-1} ref={title} className="text-xl font-bold">文書工具</h1>
      <p className={'mt-1 ' + muted}>檔案和文字不會上傳；離開頁面後清除。</p>
    </header>
    <div role="group" aria-label="文書工具" className="flex flex-wrap gap-2">
      {[['pdf', 'PDF 轉文字'], ['count', '字數統計']].map(([id, label]) => <button key={id} type="button" aria-pressed={mode === id} onClick={() => {
        if (mode !== id) { resetPdf(); setText(''); setMode(id); }
      }} className={secondary + ' aria-pressed:border-gold aria-pressed:font-semibold'}>{label}</button>)}
    </div>
    {mode === 'pdf' ? <div className={panel}>
      <label htmlFor="kdl-doc-pdf" className="block text-sm font-semibold">選擇 PDF</label>
      <p id="kdl-doc-pdf-help" className={muted}>上限 10 MiB、100 頁。只讀取文字層，不保留排版，也不辨識掃描影像。請核對多欄或表格的順序。</p>
      <input id="kdl-doc-pdf" type="file" accept=".pdf,application/pdf" aria-describedby="kdl-doc-pdf-help" onChange={selectFile} className="block min-h-11 w-full min-w-0 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold file:mr-2 file:min-h-11 file:rounded-lg file:border file:border-zinc-400 file:bg-paper file:px-3 file:text-sm dark:file:bg-obsidian dark:file:text-white" />
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <p role="status" className={muted}>{busy ? '正在擷取文字…' : result ? `已擷取 ${result.pageCount - result.emptyPages.length}／${result.pageCount} 頁` : ''}</p>
      {(busy || result) && <button type="button" className={secondary} onClick={resetPdf}>{busy ? '取消' : '清除結果'}</button>}
      {result && <>
        {!!result.emptyPages.length && <p role="alert" className="break-words text-sm text-amber-800 dark:text-amber-200">未擷取第 {result.emptyPages.join('、')} 頁。這些頁面可能是空白或掃描影像。</p>}
        <label htmlFor="kdl-doc-result" className="block text-sm font-semibold">擷取結果</label>
        <textarea id="kdl-doc-result" className={area} rows={7} readOnly value={result.text} />
        <button type="button" onClick={downloadText} className={primary}><Download size={16} aria-hidden="true" />下載 TXT</button>
      </>}
    </div> : <div className={panel}>
      <label htmlFor="kdl-doc-text" className="block text-sm font-semibold">要統計的文字</label>
      <textarea id="kdl-doc-text" className={area} rows={6} maxLength={MAX_COUNT_TEXT_UNITS} value={text} onChange={event => setText(event.currentTarget.value)} placeholder="貼上文字" />
      <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <div><dt className={muted}>字元</dt><dd className="font-mono font-semibold">{stats.characters}</dd></div>
        <div><dt className={muted}>不含空白</dt><dd className="font-mono font-semibold">{stats.withoutSpaces}</dd></div>
        <div><dt className={muted}>行數</dt><dd className="font-mono font-semibold">{stats.lines}</dd></div>
      </dl>
      <p className={muted}>長度上限 20,000。標點和英文字母各算一個字元。</p>
    </div>}
  </section>;
}
