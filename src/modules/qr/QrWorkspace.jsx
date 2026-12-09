import React, { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { BYTE_LIMIT, byteLength, createQr, drawQr, imageGeometry, imageSvg } from './qrTools.mjs';

const QrReadPanel=lazy(()=>import('./QrReadPanel'));
const field = 'mt-1 w-full min-w-0 rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:border-zinc-700';
const pane = 'min-w-0 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-obsidian-surface sm:p-5';
const muted = 'text-sm text-slateink dark:text-zinc-400';
const button = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-50 dark:border-zinc-700';
const primary = button + ' border-transparent bg-charcoal text-white dark:bg-gold dark:text-charcoal';

function download(blob, extension) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  try {
    link.href = url;
    link.download = `kdl-qr.${extension}`;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
}

export default function QrWorkspace({ onBack }) {
  const id = useId();
  const [mode,setMode]=useState('write');
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [pngPending, setPngPending] = useState(false);
  const generation = useRef(0);
  const bytes = byteLength(text);
  useEffect(() => () => { generation.current++; }, []);

  function resetOutput() {
    generation.current++;
    setResult(null);
    setMessage('');
    setError('');
    setPngPending(false);
  }

  function updateText(event) {
    const value = event.target.value;
    resetOutput();
    if (value.length > BYTE_LIMIT * 4) {
      setText('');
      setError(`貼上的內容太長，沒有截短或產生 QR Code。請縮到 ${BYTE_LIMIT} 個位元組內再貼上。`);
      return;
    }
    setText(value);
  }

  function submit(event) {
    event.preventDefault();
    resetOutput();
    try {
      const qr = createQr(text);
      setResult({ qr, geometry: imageGeometry(qr) });
      setMessage('QR Code 已產生，可以下載。');
    } catch (exception) {
      setError(exception instanceof Error && !(exception instanceof RangeError) ? exception.message : '無法產生 QR Code，請縮短內容後再試。');
    }
  }

  function saveSvg() {
    if (!result) return;
    try {
      download(new Blob([imageSvg(result.geometry)], { type: 'image/svg+xml;charset=utf-8' }), 'svg');
      setMessage('已準備 SVG 檔。');
      setError('');
    } catch { setError('無法下載 SVG，請重試。'); }
  }

  function savePng() {
    if (!result || pngPending) return;
    const token = generation.current;
    try {
      setPngPending(true);
      const canvas = document.createElement('canvas');
      drawQr(canvas, result.qr);
      canvas.toBlob(blob => {
        if (token !== generation.current) return;
        try {
          if (!blob) throw new Error();
          download(blob, 'png');
          setMessage('已準備 PNG 檔。');
          setError('');
        } catch { setError('無法下載 PNG，請重試或改用 SVG。'); }
        finally { setPngPending(false); }
      }, 'image/png');
    } catch {
      setError('無法下載 PNG，請重試或改用 SVG。');
      setPngPending(false);
    }
  }

  return <section aria-labelledby={`${id}-heading`} className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
      <div><h1 id={`${id}-heading`} className="text-xl font-bold">{mode==='read'?'QR Code 讀取器':'QR Code 產生器'}</h1>
        <p className={`${muted} mt-1`}>{mode==='read'?'從圖片查看 QR Code 的內容。':'把文字或網址轉成 QR Code。不會開啟網址，也不會上傳內容。'}</p></div>
      {typeof onBack === 'function' && <button type="button" onClick={onBack} className={button}>返回</button>}
    </header>
    <div role="group" aria-label="QR Code 工具" className="flex flex-wrap gap-2">
      <button type="button" className={mode==='write'?primary:button} aria-pressed={mode==='write'} onClick={()=>setMode('write')}>產生</button>
      <button type="button" className={mode==='read'?primary:button} aria-pressed={mode==='read'} onClick={()=>setMode('read')}>讀取圖片</button>
    </div>
    {mode==='read'?<Suspense fallback={<p role="status" className={muted}>載入讀取工具…</p>}><QrReadPanel/></Suspense>:<>

    <div className="grid gap-4 md:grid-cols-2">
      <form className={`${pane} space-y-3`} onSubmit={submit}>
        <label htmlFor={`${id}-text`} className="block text-sm font-semibold">文字或網址</label>
        <textarea className={field} id={`${id}-text`} aria-describedby={`${id}-length`} rows={6}
          value={text} onChange={updateText} />
        <p id={`${id}-length`} className={bytes > BYTE_LIMIT ? 'text-sm text-red-700 dark:text-red-300' : muted}>{bytes} / {BYTE_LIMIT} 位元組。中文和表情符號通常佔好幾個。</p>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={primary}>產生 QR Code</button>
          <button type="button" className={button} disabled={!text} onClick={() => { setText(''); resetOutput(); }}>清除內容</button>
        </div>
      </form>
      <section aria-labelledby={`${id}-preview`} className={pane}>
        <h2 id={`${id}-preview`} className="font-semibold">預覽與下載</h2>
        {result ? <>
          <svg role="img" aria-label="產生的 QR Code" viewBox={`0 0 ${result.geometry.size} ${result.geometry.size}`}
            shapeRendering="crispEdges" className="mx-auto mt-3 block aspect-square w-full max-w-64 rounded-lg border border-zinc-200 bg-white dark:border-zinc-700">
            <rect width={result.geometry.size} height={result.geometry.size} fill="#fff" />
            <path fill="#000" d={result.geometry.path} />
          </svg>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={savePng} disabled={pngPending}>下載 PNG</button>
            <button type="button" className={button} onClick={saveSvg}>下載 SVG</button>
          </div>
        </> : <p className={`${muted} mt-2`}>輸入內容並產生後，這裡會顯示 QR Code。</p>}
      </section>
    </div>
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    <p role="status" className={muted}>{message}</p>
    </>}
  </section>;
}
