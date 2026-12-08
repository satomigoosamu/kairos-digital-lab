import WorkbenchBackupControls from './WorkbenchBackupControls';
import React, { useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import ModuleIcon, { moduleDescription } from '../ModuleIcon';
import { CATEGORIES } from '../../registry/moduleRegistry';
import { WORKBENCH_MODULES, loadWorkbench, saveWorkbench, WORKBENCH_PRESETS, defaultWorkbench, toggleWorkbenchModule, moveWorkbenchModule, workbenchPreset } from '../../utils/workbenchPreferences';

const button = 'min-h-11 rounded-lg border border-zinc-300 px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:border-zinc-700';
const storage = () => { try { return window.localStorage; } catch { return null; } };

export default function Workbench({ onOpenModule, projectCount, maxFreeProjects, onBrowseModules }) {
  const [initial] = useState(() => loadWorkbench(storage()));
  const [data, setData] = useState(initial.data);
  const [message, setMessage] = useState(initial.warning);
  const [editing, setEditing] = useState(false);
  const [presetId, setPresetId] = useState('custom');
  const [pending, setPending] = useState(null);
  const confirmation = useRef(null);
  const selectionRefs = useRef({});
  const selectedPreset = WORKBENCH_PRESETS.find(p => p.id === presetId);
  const pinned = data.pinnedModuleIds.map(id => WORKBENCH_MODULES.find(m => m.id === id)).filter(Boolean);
  function update(next, success = '常用工具已儲存於此瀏覽器。') {
    if (!next) return;
    setData(next);
    setPresetId('custom');
    setMessage(saveWorkbench(storage(), next) ? success : '無法儲存工作台設定；目前調整僅保留在本頁。請檢查瀏覽器儲存空間或權限。');
  }
  function toggle(id) { update(toggleWorkbenchModule(data, id)); }
  function requestChange(action) { setPending(action); confirmation.current.showModal(); }
  function confirmChange() {
    const next = pending?.type === 'reset' ? defaultWorkbench() : workbenchPreset(pending?.id);
    update(next, pending?.type === 'reset' ? '已恢復初始工具，原有資料保留。' : '已套用職業預設，原有資料保留。');
    confirmation.current.close();
  }
  return <section aria-labelledby="workbench-title" className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-5 dark:border-zinc-800">
      <div><h1 id="workbench-title" className="text-xl font-bold">我的工作台</h1>
        <p className="mt-2 text-sm text-slateink dark:text-zinc-400">把常用工具釘在這裡，下次直接開。</p>
        <p className="mt-2 text-xs text-slateink dark:text-zinc-400">題庫工作區 {projectCount}/{maxFreeProjects}；常用工具數量不限，調整捷徑不會刪除資料。</p></div>
      <button type="button" className={button} aria-expanded={editing} aria-controls="workbench-tools" onClick={() => setEditing(value => !value)}>{editing ? '完成調整' : '調整常用工具'}</button>
    </header>
    <button type="button" className={button} onClick={onBrowseModules}>瀏覽模組中心</button>
    <dialog ref={confirmation} aria-labelledby="workbench-confirm-title" onClose={() => setPending(null)} className="w-[calc(100%-2rem)] max-w-md rounded-xl border border-zinc-300 bg-white p-5 text-charcoal backdrop:bg-black/60 dark:border-zinc-700 dark:bg-obsidian-surface dark:text-zinc-100">
      <h2 id="workbench-confirm-title" className="font-semibold">{pending?.type === 'reset' ? '恢復初始工具？' : `套用${WORKBENCH_PRESETS.find(p => p.id === pending?.id)?.label || ''}預設？`}</h2>
      <p className="mt-3 text-sm">這會取代目前的常用工具與順序，只調整工作台捷徑，不會刪除題庫、紀錄或工具資料。</p>
      <div className="mt-4 flex flex-wrap gap-2"><button type="button" autoFocus className={button} onClick={() => confirmation.current.close()}>取消變更</button><button type="button" className={button} onClick={confirmChange}>確認變更</button></div>
    </dialog>
    <p role="status" className="text-sm text-slateink dark:text-zinc-300">{message}</p>
    {editing && <fieldset id="workbench-tools" className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-obsidian-surface">
      <legend className="px-1 text-sm font-semibold">選擇常用工具</legend>
      <div className="grid gap-2 sm:grid-cols-2">{WORKBENCH_MODULES.map(m => <label key={m.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 focus-within:ring-2 focus-within:ring-gold">
        <input ref={el => { selectionRefs.current[m.id] = el; }} type="checkbox" checked={data.pinnedModuleIds.includes(m.id)} onChange={() => toggle(m.id)} className="h-4 w-4 accent-[#C5A059]" />{m.label}
      </label>)}</div>
      <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-700">
        <label htmlFor="workbench-preset" className="block text-sm font-semibold">職業預設</label>
        <div className="mt-2 flex flex-wrap gap-2"><select id="workbench-preset" value={presetId} onChange={e => setPresetId(e.target.value)} className={button+' bg-white dark:bg-obsidian-surface'}><option value="custom">自訂（保留目前配置）</option>{WORKBENCH_PRESETS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
          <button type="button" disabled={!selectedPreset} className={button+' disabled:opacity-40'} onClick={() => requestChange({type:'preset',id:presetId})}>套用預設</button>
          <button type="button" className={button} onClick={() => requestChange({type:'reset'})}>恢復初始工具</button>
        </div>
        <p className="mt-2 text-sm text-slateink dark:text-zinc-400">{selectedPreset?.description || '可自行勾選工具，並使用下方按鈕調整順序。'}</p>
      </div>
      {pinned.length > 0 && <div className="mt-4"><h2 className="text-sm font-semibold">常用工具順序</h2><ol aria-label="常用工具排序" className="mt-2 divide-y divide-zinc-200 dark:divide-zinc-700">{pinned.map((m,index) => <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="min-w-0 break-words text-sm">{m.label}</span><div className="flex flex-wrap gap-1">
        <button type="button" disabled={index===0} className={button+' disabled:opacity-40'} aria-label={`上移${m.label}`} onClick={() => update(moveWorkbenchModule(data,m.id,-1), `已上移${m.label}。`)}>上移</button>
        <button type="button" disabled={index===pinned.length-1} className={button+' disabled:opacity-40'} aria-label={`下移${m.label}`} onClick={() => update(moveWorkbenchModule(data,m.id,1), `已下移${m.label}。`)}>下移</button>
        <button type="button" className={button} aria-label={`移除${m.label}捷徑`} onClick={() => {toggle(m.id); selectionRefs.current[m.id]?.focus();}}>移除</button>
      </div></li>)}</ol></div>}
      <p className="mt-3 text-xs text-slateink dark:text-zinc-400">設定保存在此瀏覽器，可使用工作台配置備份；不包含於學習備份。原有分類仍可開啟全部工具。</p>
    </fieldset>}
    {pinned.length ? <ul className="grid gap-3 sm:grid-cols-2">{pinned.map(m => <li key={m.id}>
      <button type="button" onClick={() => onOpenModule(m.id)} className="flex h-full min-h-11 w-full items-center gap-3 rounded-xl border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian-surface" aria-label={`開啟${m.label}`}>
        <ModuleIcon moduleId={m.id} />
        <span className="min-w-0 flex-1"><span className="block font-semibold">{m.label}</span><span className="mt-1 block text-sm text-slateink dark:text-zinc-400">{moduleDescription(m.id)}</span><span className="mt-1 block text-xs text-slateink dark:text-zinc-400">{CATEGORIES.find(c => c.id === m.categoryId)?.label}</span></span>
        <ChevronRight size={18} className="shrink-0 text-slateink dark:text-zinc-400" aria-hidden="true" focusable="false" />
      </button>
    </li>)}</ul> : <div className="rounded-xl border border-dashed border-zinc-300 p-6 dark:border-zinc-700"><p>工作台尚未放入工具。</p><button type="button" className={button+' mt-3'} onClick={() => setEditing(true)}>選擇常用工具</button></div>}
    <WorkbenchBackupControls data={data} onRestored={next => { setData(next); setPresetId('custom'); setMessage('工作台配置已還原。'); }} />
  </section>;
}
