import React, { useEffect, useRef, useState } from 'react';
import { NAVIGATION } from '../../registry/moduleRegistry';
import { MAX_PREFERENCES_BACKUP_BYTES, serializePreferencesBackup, validatePreferencesBackup } from '../../utils/preferencesBackup';
const domains = [{id:'workbench',label:'我的工作台'},{id:'catalog',label:'模組中心'},...NAVIGATION];

const button = 'min-h-11 rounded-lg border border-zinc-300 px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:border-zinc-700';
export default function PreferencesBackupControls({ data, onRestore }) {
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
      url = URL.createObjectURL(new Blob([serializePreferencesBackup(data)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url; link.download = 'kairos-preferences-backup.json'; link.click();
      setMessage('已產生主題與導覽備份，請確認下載檔案。');
    } catch { setMessage('無法產生主題與導覽備份，請重試。'); }
    finally { if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  async function read(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const token = ++request.current;
    setReading(true); setMessage('');
    try {
      if (file.size > MAX_PREFERENCES_BACKUP_BYTES) throw new Error('主題與導覽備份不可超過 16 KB。');
      const next = validatePreferencesBackup(await file.text());
      if (token === request.current) setPreview(next);
    } catch (error) { if (token === request.current) setMessage(error.message); }
    finally { if (token === request.current) setReading(false); }
  }
  function restore() {
    if (!onRestore(preview)) {
      setMessage('還原未儲存，原有主題與頁面保留。請檢查瀏覽器儲存空間或權限後重試。');
      dialog.current.close();
      return;
    }
    setMessage('主題與導覽已還原，題庫及工具資料保留。');
    dialog.current.close();
  }
  return <details className="mx-auto my-4 w-[calc(100%-2rem)] max-w-5xl border-t border-zinc-200 pt-4 dark:border-zinc-800"><summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">主題與導覽備份</summary>

    <p className="mt-2 text-xs text-slateink dark:text-zinc-400">只包含深淺色與開啟頁面，不含專案選擇、題庫、續答、工作台配置或換算資料。還原後保留此瀏覽器目前選擇的題庫。</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className={button} disabled={reading} onClick={download}>匯出主題與導覽</button>
      <button type="button" className={button} disabled={reading} onClick={() => input.current.click()}>{reading ? '讀取配置中…' : '還原主題與導覽'}</button>
    </div>
    <input ref={input} type="file" accept=".json" className="hidden" aria-label="選擇主題與導覽備份" onChange={read} />
    <p role="status" className="mt-2 text-sm text-slateink dark:text-zinc-300">{message}</p>
    <dialog ref={dialog} aria-labelledby="preferences-backup-confirm-title" onClose={() => setPreview(null)} className="w-[calc(100%-2rem)] max-w-md rounded-xl border border-zinc-300 bg-white p-5 text-charcoal backdrop:bg-black/60 dark:border-zinc-700 dark:bg-obsidian-surface dark:text-zinc-100">
      <h2 id="preferences-backup-confirm-title" className="font-semibold">還原主題與導覽？</h2>
      <p className="mt-3 text-sm">將取代目前主題與開啟頁面。建議先匯出目前設定；題庫與工具資料不會變更。</p>
      <p className="mt-3 text-sm">主題：{preview?.darkMode ? '深色' : '淺色'}；頁面：{domains.find(d=>d.id===preview?.activeDomain)?.label}。</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" autoFocus className={button} onClick={() => dialog.current.close()}>取消還原配置</button>
        <button type="button" className={button} onClick={restore}>確認還原配置</button>
      </div>
    </dialog>
  </details>;
}
