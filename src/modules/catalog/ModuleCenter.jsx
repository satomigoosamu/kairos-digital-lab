import React, { useId, useState } from 'react';
import { CATEGORIES } from '../../registry/moduleRegistry';
import { CATALOG_MODULES, MODULE_DETAILS, searchModules } from '../../registry/moduleCatalog';

const control = 'min-h-11 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian-surface';
export default function ModuleCenter({ onOpenModule }) {
  const uid = useId();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const results = searchModules(query, categoryId);
  const category = CATEGORIES.find(c => c.id === categoryId);
  const categoryCount = CATALOG_MODULES.filter(m => m.categoryId === categoryId).length;
  function reset() { setQuery(''); setCategoryId('all'); }
  return <section aria-labelledby={`${uid}-title`} className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
    <header className="border-b border-zinc-200 pb-5 dark:border-zinc-800">
      <h1 id={`${uid}-title`} className="text-xl font-bold">模組中心</h1>
      <p className="mt-2 text-sm text-slateink dark:text-zinc-400">找到適合手邊工作的工具，直接開啟使用。</p>
    </header>
    <div className="space-y-2">
      <label htmlFor={`${uid}-search`} className="block text-sm font-semibold">搜尋工具</label>
      <div className="flex gap-2"><input id={`${uid}-search`} name="module-search" type="search" maxLength={200} autoComplete="off" value={query} onChange={e => setQuery(e.target.value)} placeholder="例如：換算、PDF、Prompt…" className={control+' min-w-0 flex-1'} />
        {query && <button type="button" className={control} onClick={() => setQuery('')}>清除搜尋</button>}
      </div>
    </div>
    <nav aria-label="模組分類" className="flex flex-wrap gap-2">
      {[{id:'all',label:'全部工具'}, ...CATEGORIES].map(c => <button key={c.id} type="button" aria-pressed={categoryId === c.id} onClick={() => setCategoryId(c.id)} className={control+' aria-pressed:border-gold aria-pressed:font-semibold'}>{c.label}<span className="ml-2 font-mono text-xs text-slateink dark:text-zinc-400">{c.id === 'all' ? CATALOG_MODULES.length : CATALOG_MODULES.filter(m => m.categoryId === c.id).length}</span></button>)}
    </nav>
    <p role="status" className="text-sm text-slateink dark:text-zinc-400">{category?.label || '全部工具'}：找到 {results.length} 個工具</p>
    {results.length ? <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white px-4 dark:divide-zinc-700 dark:border-zinc-700 dark:bg-obsidian-surface">{results.map(m => <li key={m.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
      <div className="min-w-0 flex-1 basis-48"><p className="text-xs text-slateink dark:text-zinc-400">{CATEGORIES.find(c => c.id === m.categoryId)?.label}</p><h2 className="mt-1 font-semibold">{m.label}</h2><p className="mt-2 text-sm text-slateink dark:text-zinc-400">{MODULE_DETAILS[m.id]?.description}</p></div>
      <button type="button" className={control} onClick={() => onOpenModule(m.id)} aria-label={`開啟${m.label}`}>開啟工具</button>
    </li>)}</ul> : <div className="rounded-xl border border-dashed border-zinc-300 p-6 dark:border-zinc-700">
      <h2 className="font-semibold">{categoryId !== 'all' && categoryCount === 0 ? '此分類尚無可用工具' : '找不到符合條件的工具'}</h2>
      <p className="mt-2 text-sm text-slateink dark:text-zinc-400">{categoryId !== 'all' && categoryCount === 0 ? '目前只列出已實作的工具，可切換其他分類繼續瀏覽。' : '試試其他關鍵字，或清除條件查看全部工具。'}</p>
      <button type="button" className={control+' mt-4'} onClick={reset}>查看全部工具</button>
    </div>}
  </section>;
}
