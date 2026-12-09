import React, { useEffect, useId, useRef, useState } from 'react';
import { CATEGORIES } from '../../registry/moduleRegistry';
import { CATALOG_MODULES, searchModules } from '../../registry/moduleCatalog';
import { pdfModeForSearch } from '../pdfPages/pdfPageModes.mjs';

import { ChevronDown, ChevronRight } from 'lucide-react';
import ModuleIcon, { moduleDescription } from '../ModuleIcon';

const control = 'min-h-11 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian-surface';
export default function ModuleCenter({ onOpenModule, resume }) {
  const uid = useId();
  const searchInput = useRef(null);
  const lastResult = useRef(null);
  const [query, setQuery] = useState(() => resume?.query ?? '');
  const [categoryId, setCategoryId] = useState(() => resume?.categoryId ?? 'all');
  const [showCategories, setShowCategories] = useState(() => resume?.showCategories ?? false);
  useEffect(() => {
    if (resume) (lastResult.current ?? searchInput.current)?.focus();
  }, [resume]);
  const results = searchModules(query, categoryId);
  const pdfMode = pdfModeForSearch(query);
  const open = id => onOpenModule(id, id === 'pdf-pages' ? pdfMode?.id : undefined, { query, categoryId, showCategories, resultId: id });
  const category = CATEGORIES.find(c => c.id === categoryId);
  const categoryCount = CATALOG_MODULES.filter(m => m.categoryId === categoryId).length;
  function reset() { setQuery(''); setCategoryId('all'); searchInput.current?.focus(); }
  function searchTask(task) { setQuery(query === task ? '' : task); setCategoryId('all'); }
  function handleSearchKey(event) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229 || !query.trim() || results.length !== 1) return;
    event.preventDefault();
    open(results[0].id);
  }
  return <section aria-labelledby={`${uid}-title`} className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
    <header className="border-b border-zinc-200 pb-3 dark:border-zinc-800">
      <h1 id={`${uid}-title`} className="text-xl font-bold">模組中心</h1>
    </header>
    <div className="space-y-2">
      <label htmlFor={`${uid}-search`} className="block text-sm font-semibold">搜尋工具</label>
      <div className="flex gap-2"><input ref={searchInput} id={`${uid}-search`} name="module-search" type="search" maxLength={200} autoComplete="off" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={handleSearchKey} enterKeyHint="search" placeholder="例如：PDF 刪頁、算折扣" className={control+' min-w-0 flex-1'} />
        {query && <button type="button" className={control} onClick={() => {setQuery(''); searchInput.current?.focus();}}>清除搜尋</button>}
      </div>
    </div>
    <div role="group" aria-label="按用途搜尋" className="flex flex-wrap gap-1.5">
      {['匯入題庫','算百分比','摩斯轉文字','專注計時'].map(task => <button key={task} type="button" aria-pressed={categoryId === 'all' && query === task} onClick={() => searchTask(task)} className={control+' px-2.5 text-xs aria-pressed:border-gold aria-pressed:font-semibold'}>{task}</button>)}
    </div>
    <button type="button" aria-expanded={showCategories} aria-controls={`${uid}-categories`} onClick={() => setShowCategories(open => !open)} className={control+' inline-flex items-center gap-1.5 sm:hidden'}>
      {category ? `分類：${category.label}` : '按分類找'}<ChevronDown size={16} className={showCategories ? 'rotate-180' : ''} aria-hidden="true" />
    </button>
    <nav id={`${uid}-categories`} aria-label="模組分類" className={(showCategories ? 'flex' : 'hidden sm:flex')+' flex-wrap gap-2'}>
      {[{id:'all',label:'全部工具'}, ...CATEGORIES].map(c => <button key={c.id} type="button" aria-pressed={categoryId === c.id} onClick={() => setCategoryId(c.id)} className={control+' aria-pressed:border-gold aria-pressed:font-semibold'}>{c.label}<span className="ml-2 font-mono text-xs text-slateink dark:text-zinc-400">{c.id === 'all' ? CATALOG_MODULES.length : CATALOG_MODULES.filter(m => m.categoryId === c.id).length}</span></button>)}
    </nav>
    <p role="status" className="text-sm text-slateink dark:text-zinc-400">{category?.label || '全部工具'} · {results.length} 個</p>
    {results.length ? <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white dark:divide-zinc-700 dark:border-zinc-700 dark:bg-obsidian-surface">{results.map(m => <li key={m.id} className="first:[&>button]:rounded-t-xl last:[&>button]:rounded-b-xl">
      <button type="button" className="flex min-h-11 w-full items-center gap-3 px-3 py-4 text-left hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold dark:hover:bg-zinc-800 sm:px-4" ref={m.id === resume?.resultId ? lastResult : undefined} onClick={() => open(m.id)} aria-label={`開啟${m.label}`} aria-describedby={m.id === 'pdf-pages' && pdfMode ? `${uid}-pdf-mode` : undefined}>
        <ModuleIcon moduleId={m.id} />
        <span className="min-w-0 flex-1"><span className="block font-semibold">{m.label}</span><span className="mt-1 block text-sm text-slateink dark:text-zinc-400">{m.id === 'pdf-pages' && pdfMode ? <span id={`${uid}-pdf-mode`}>直接開啟：{pdfMode.label}</span> : moduleDescription(m.id)}</span><span className="mt-1 block text-xs text-slateink dark:text-zinc-400">{CATEGORIES.find(c => c.id === m.categoryId)?.label}</span></span>
        <ChevronRight size={18} className="shrink-0 text-slateink dark:text-zinc-400" aria-hidden="true" focusable="false" />
      </button>
    </li>)}</ul> : <div className="rounded-xl border border-dashed border-zinc-300 p-6 dark:border-zinc-700">
      <h2 className="font-semibold">{categoryId !== 'all' && categoryCount === 0 ? '此分類尚無可用工具' : '找不到符合條件的工具'}</h2>
      <p className="mt-2 text-sm text-slateink dark:text-zinc-400">{categoryId !== 'all' && categoryCount === 0 ? '先看看其他分類的工具。' : '換個關鍵字，或查看全部工具。'}</p>
      <button type="button" className={control+' mt-4'} onClick={reset}>查看全部工具</button>
    </div>}
  </section>;
}
