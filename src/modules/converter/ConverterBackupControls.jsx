import React, { useEffect, useRef, useState } from 'react';
import { save } from './converterStorage';
import { categoryById } from './unitDefinitions';
import { MAX_CONVERTER_BACKUP_BYTES, serializeConverterBackup, validateConverterBackup } from './converterBackup';

const button = 'min-h-11 rounded-lg border border-zinc-300 px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:border-zinc-700';
export default function ConverterBackupControls({ data, onRestored }) {
  const input = useRef(null);
  const dialog = useRef(null);
  const request = useRef(0);
  const [preview, setPreview] = useState(null);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => () => { request.current++; }, []);
  useEffect(() => { if (preview) dialog.current.showModal(); }, [preview]);
  function download() {
    let url;
    try {
      url = URL.createObjectURL(new Blob([serializeConverterBackup(data)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url; link.download = 'kairos-converter-backup.json'; link.click();
      setMessage('已產生換算配置備份，請確認下載檔案。');
    } catch { setMessage('無法產生換算配置備份，請重試。'); }
    finally { if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  async function read(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const token = ++request.current;
    setReading(true); setMessage('');
    try {
      if (file.size > MAX_CONVERTER_BACKUP_BYTES) throw new Error('換算配置備份不可超過 256 KB。');
      const next = validateConverterBackup(await file.text());
      if (token === request.current) setPreview(next);
    } catch (error) { if (token === request.current) setMessage(error.message); }
    finally { if (token === request.current) setReading(false); }
  }
  function restore() {
    let saved = false;
    try { saved = save(window.localStorage, preview); } catch { /* Denied storage access. */ }
    if (!saved) {
      setMessage('還原未儲存，原有換算配置保留。請檢查瀏覽器儲存空間或權限後重試。');
      dialog.current.close();
      return;
    }
    onRestored(preview);
    setMessage('換算配置已還原，題庫與工作台資料保留。');
    dialog.current.close();
  }
  return <section aria-labelledby="converter-backup-title" className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
    <h2 id="converter-backup-title" className="text-sm font-semibold">換算配置備份</h2>
    <p className="mt-2 text-xs text-slateink dark:text-zinc-400">包含常用換算類別與順序、快捷組合、歷史紀錄及顯示精度；不含目前輸入、題庫或工作台配置。歷史可能含工作數值，請自行妥善保管下載檔案。</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className={button} disabled={reading} onClick={download}>匯出換算配置</button>
      <button type="button" className={button} disabled={reading} onClick={() => input.current.click()}>{reading ? '讀取配置中…' : '還原換算配置'}</button>
    </div>
    <input ref={input} type="file" accept=".json" className="hidden" aria-label="選擇換算配置備份" onChange={read} />
    <p role="status" className="mt-2 text-sm text-slateink dark:text-zinc-300">{message}</p>
    <dialog ref={dialog} aria-labelledby="converter-backup-confirm-title" onClose={() => setPreview(null)} className="w-[calc(100%-2rem)] max-w-md rounded-xl border border-zinc-300 bg-white p-5 text-charcoal backdrop:bg-black/60 dark:border-zinc-700 dark:bg-obsidian-surface dark:text-zinc-100">
      <h2 id="converter-backup-confirm-title" className="font-semibold">還原換算配置？</h2>
      <p className="mt-3 text-sm">將取代目前的常用類別、快捷組合、歷史紀錄及精度。建議先匯出目前配置；題庫、工作台及目前換算輸入不會變更。</p>
      <p className="mt-3 text-sm">常用類別 {preview?.pinned.length || 0} 個；快捷 {preview?.shortcuts.length || 0} 組；歷史 {preview?.history.length || 0} 筆；小數 {preview?.precision} 位。</p>
      {preview?.pinned.length ? <ol className="mt-3 max-h-48 list-inside list-decimal overflow-y-auto text-sm">{preview.pinned.map(id => <li key={id}>{categoryById(id).label}</li>)}</ol> : <p className="mt-3 text-sm">此備份沒有常用類別，還原後仍可從更多工具加入。</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" autoFocus className={button} onClick={() => dialog.current.close()}>取消還原配置</button>
        <button type="button" className={button} onClick={restore}>確認還原配置</button>
      </div>
    </dialog>
  </section>;
}
