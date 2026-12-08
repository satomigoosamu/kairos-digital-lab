import React, { useId, useState } from 'react';
import { CATEGORIES } from '../../registry/moduleRegistry';
import { CATALOG_MODULES, searchModules } from '../../registry/moduleCatalog';

import { ChevronRight } from 'lucide-react';
import ModuleIcon, { moduleDescription } from '../ModuleIcon';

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
      <p className="mt-2 text-sm text-slateink dark:text-zinc-400">輸入工具名稱或用途，也可以按分類找。</p>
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
    {results.length ? <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white dark:divide-zinc-700 dark:border-zinc-700 dark:bg-obsidian-surface">{results.map(m => <li key={m.id} className="first:[&>button]:rounded-t-xl last:[&>button]:rounded-b-xl">
      <button type="button" className="flex min-h-11 w-full items-center gap-3 px-3 py-4 text-left hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold dark:hover:bg-zinc-800 sm:px-4" onClick={() => onOpenModule(m.id)} aria-label={`開啟${m.label}`}>
        <ModuleIcon moduleId={m.id} />
        <span className="min-w-0 flex-1"><span className="block font-semibold">{m.label}</span><span className="mt-1 block text-sm text-slateink dark:text-zinc-400">{moduleDescription(m.id)}</span><span className="mt-1 block text-xs text-slateink dark:text-zinc-400">{CATEGORIES.find(c => c.id === m.categoryId)?.label}</span></span>
        <ChevronRight size={18} className="shrink-0 text-slateink dark:text-zinc-400" aria-hidden="true" focusable="false" />
      </button>
    </li>)}</ul> : <div className="rounded-xl border border-dashed border-zinc-300 p-6 dark:border-zinc-700">
      <h2 className="font-semibold">{categoryId !== 'all' && categoryCount === 0 ? '此分類尚無可用工具' : '找不到符合條件的工具'}</h2>
      <p className="mt-2 text-sm text-slateink dark:text-zinc-400">{categoryId !== 'all' && categoryCount === 0 ? '先看看其他分類的工具。' : '換個關鍵字，或查看全部工具。'}</p>
      <button type="button" className={control+' mt-4'} onClick={reset}>查看全部工具</button>
    </div>}
  </section>;
}
