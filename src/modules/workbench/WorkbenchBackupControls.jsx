import React, { useEffect, useRef, useState } from 'react';
import { WORKBENCH_MODULES, saveWorkbench } from '../../utils/workbenchPreferences';
import { MAX_WORKBENCH_BACKUP_BYTES, serializeWorkbenchBackup, validateWorkbenchBackup } from '../../utils/workbenchBackup';

const button = 'min-h-11 rounded-lg border border-zinc-300 px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:border-zinc-700';
export default function WorkbenchBackupControls({ data, onRestored }) {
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
      url = URL.createObjectURL(new Blob([serializeWorkbenchBackup(data)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url; link.download = 'kairos-workbench-backup.json'; link.click();
      setMessage('已產生工作台配置備份，請確認下載檔案。');
    } catch { setMessage('無法產生工作台配置備份，請重試。'); }
    finally { if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  async function read(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const token = ++request.current;
    setReading(true); setMessage('');
    try {
      if (file.size > MAX_WORKBENCH_BACKUP_BYTES) throw new Error('工作台配置備份不可超過 256 KB。');
      const next = validateWorkbenchBackup(await file.text());
      if (token === request.current) setPreview(next);
    } catch (error) { if (token === request.current) setMessage(error.message); }
    finally { if (token === request.current) setReading(false); }
  }
  function restore() {
    let saved = false;
    try { saved = saveWorkbench(window.localStorage, preview); } catch { /* Denied storage access. */ }
    if (!saved) {
      setMessage('還原未儲存，原有工作台配置保留。請檢查瀏覽器儲存空間或權限後重試。');
      dialog.current.close();
      return;
    }
    onRestored(preview);
    setMessage('工作台配置已還原，題庫與其他工具資料保留。');
    dialog.current.close();
  }
  return <section aria-labelledby="workbench-backup-title" className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
    <h2 id="workbench-backup-title" className="text-sm font-semibold">工作台配置備份</h2>
    <p className="mt-2 text-xs text-slateink dark:text-zinc-400">只包含常用工具與順序，不包含題庫、作答紀錄、換算設定或主題偏好。題庫請使用學習工具的本機備份。</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className={button} disabled={reading} onClick={download}>匯出工作台配置</button>
      <button type="button" className={button} disabled={reading} onClick={() => input.current.click()}>{reading ? '讀取配置中…' : '還原工作台配置'}</button>
    </div>
    <input ref={input} type="file" accept=".json" className="hidden" aria-label="選擇工作台配置備份" onChange={read} />
    <p role="status" className="mt-2 text-sm text-slateink dark:text-zinc-300">{message}</p>
    <dialog ref={dialog} aria-labelledby="workbench-backup-confirm-title" onClose={() => setPreview(null)} className="w-[calc(100%-2rem)] max-w-md rounded-xl border border-zinc-300 bg-white p-5 text-charcoal backdrop:bg-black/60 dark:border-zinc-700 dark:bg-obsidian-surface dark:text-zinc-100">
      <h2 id="workbench-backup-confirm-title" className="font-semibold">還原工作台配置？</h2>
      <p className="mt-3 text-sm">將以下 {preview?.pinnedModuleIds.length || 0} 個工具及順序取代目前配置。建議先匯出目前配置；題庫與其他工具資料不會變更。</p>
      {preview?.pinnedModuleIds.length ? <ol className="mt-3 max-h-48 list-inside list-decimal overflow-y-auto text-sm">{preview.pinnedModuleIds.map(id => <li key={id}>{WORKBENCH_MODULES.find(m => m.id === id)?.label}</li>)}</ol> : <p className="mt-3 text-sm">此備份為空工作台，還原後可重新加入工具。</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" autoFocus className={button} onClick={() => dialog.current.close()}>取消還原配置</button>
        <button type="button" className={button} onClick={restore}>確認還原配置</button>
      </div>
    </dialog>
  </section>;
}
