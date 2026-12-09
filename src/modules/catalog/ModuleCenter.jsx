import React, { useEffect, useLayoutEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, BriefcaseBusiness, ChevronRight, FolderOpen, GraduationCap, Lightbulb, Ruler, Sparkles, Timer } from 'lucide-react';
import { CATALOG_MODULES, searchModules } from '../../registry/moduleCatalog';
import { CATALOG_SECTIONS, catalogSectionFor } from '../../registry/catalogSections.mjs';
import { pdfModeForSearch } from '../pdfPages/pdfPageModes.mjs';
import ModuleIcon, { moduleDescription } from '../ModuleIcon';

const control = 'min-h-11 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian-surface';
const muted = 'text-sm text-slateink dark:text-zinc-400';
const sectionIcons = { office:FolderOpen, learning:GraduationCap, business:BriefcaseBusiness, engineering:Ruler, ai:Lightbulb, productivity:Timer, fortune:Sparkles };

export default function ModuleCenter({ onOpenModule, resume }) {
  const uid = useId();
  const searchInput = useRef(null);
  const lastResult = useRef(null);
  const sectionTitle = useRef(null);
  const sectionButtons = useRef(new Map());
  const pendingFocus = useRef(null);
  const [query, setQuery] = useState(() => resume?.query ?? '');
  const [sectionId, setSectionId] = useState(() => resume?.sectionId ?? null);
  const section = CATALOG_SECTIONS.find(c => c.id === sectionId);
  const hasQuery = Boolean(query.trim());
  const namedSection = !section && hasQuery ? CATALOG_SECTIONS.find(c => c.label === query.trim()) : undefined;
  const browseSections = !section && (!hasQuery || namedSection);
  const results = browseSections ? [] : searchModules(query).filter(m => !section || section.categoryIds.includes(m.categoryId));
  const pdfMode = pdfModeForSearch(query);
  const open = id => onOpenModule(id, id === 'pdf-pages' ? pdfMode?.id : undefined, { query, sectionId, resultId: id });

  useEffect(() => {
    if (resume) (lastResult.current ?? (resume.sectionId && !resume.resultId ? sectionTitle.current : null) ?? searchInput.current)?.focus();
  }, [resume]);
  useLayoutEffect(() => {
    const next = pendingFocus.current;
    if (!next) return;
    pendingFocus.current = null;
    (section ? sectionTitle.current : sectionButtons.current.get(next) ?? searchInput.current)?.focus();
  }, [section]);

  function enterSection(id) {
    pendingFocus.current = id;
    setSectionId(id);
    setQuery('');
  }
  function backToSections() {
    pendingFocus.current = sectionId;
    setSectionId(null);
    setQuery('');
  }
  function clearSearch() {
    setQuery('');
    searchInput.current?.focus();
  }
  function searchAll() {
    setSectionId(null);
    searchInput.current?.focus();
  }
  function handleSearchKey(event) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229 || !hasQuery) return;
    if (namedSection) {
      event.preventDefault();
      enterSection(namedSection.id);
    } else if (results.length === 1) {
      event.preventDefault();
      open(results[0].id);
    }
  }
  return <section aria-labelledby={`${uid}-title`} className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
    <header className="border-b border-zinc-200 pb-3 dark:border-zinc-800">
      <h1 id={`${uid}-title`} className="text-xl font-bold">模組中心</h1>
    </header>
    {section && <div className="flex flex-wrap items-center gap-3">
      <button type="button" className={control+' inline-flex items-center gap-1.5'} onClick={backToSections}><ArrowLeft size={16} aria-hidden="true" />返回所有分類</button>
      <h2 ref={sectionTitle} tabIndex={-1} className="rounded text-lg font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">{section.label}</h2>
    </div>}
    <div className="space-y-2">
      <label htmlFor={`${uid}-search`} className="block text-sm font-semibold">搜尋工具</label>
      <div className="flex gap-2">
        <input ref={searchInput} id={`${uid}-search`} name="module-search" type="search" maxLength={200} autoComplete="off" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={handleSearchKey} enterKeyHint="search" placeholder={section ? `搜尋${section.label}` : '例如：PDF 刪頁、算折扣'} className={control+' min-w-0 flex-1'} />
        {query && <button type="button" className={control+' shrink-0'} onClick={clearSearch}>清除搜尋</button>}
      </div>
    </div>
    {browseSections ? <nav aria-label="模組分類">
      <h2 className="mb-2 font-semibold">按分類找工具</h2>
      <ul className="grid gap-2 sm:grid-cols-2 sm:gap-3">{(namedSection ? [namedSection] : CATALOG_SECTIONS).map(item => {
        const Icon = sectionIcons[item.id];
        const count = CATALOG_MODULES.filter(m => item.categoryIds.includes(m.categoryId)).length;
        const descriptionId = `${uid}-catalog-${item.id}`;
        return <li key={item.id} className="min-w-0">
          <button type="button" aria-label={item.label} aria-describedby={descriptionId} ref={element => {
            if (element) sectionButtons.current.set(item.id, element); else sectionButtons.current.delete(item.id);
          }} onClick={() => enterSection(item.id)} className={control+' flex h-full w-full items-center gap-3 py-4 text-left hover:border-gold hover:bg-zinc-50 dark:hover:bg-zinc-800'}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-charcoal dark:text-gold"><Icon size={22} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5"><span className="text-base font-semibold">{item.label}</span><span className={muted}>{count} 個</span></span>
              <span id={descriptionId} className={muted+' mt-0.5 block'}>{item.description}</span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-slateink dark:text-zinc-400" aria-hidden="true" />
          </button>
        </li>;
      })}</ul>
    </nav> : <>
      <p role="status" className={muted}>{section?.label || '全站搜尋'} · {results.length} 個工具</p>
      {results.length ? <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white dark:divide-zinc-700 dark:border-zinc-700 dark:bg-obsidian-surface">{results.map(m => <li key={m.id} className="first:[&>button]:rounded-t-xl last:[&>button]:rounded-b-xl">
        <button type="button" className="flex min-h-11 w-full items-center gap-3 px-3 py-4 text-left hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold dark:hover:bg-zinc-800 sm:px-4" ref={m.id === resume?.resultId ? lastResult : undefined} onClick={() => open(m.id)} aria-label={`開啟${m.label}`} aria-describedby={m.id === 'pdf-pages' && pdfMode ? `${uid}-pdf-mode` : undefined}>
          <ModuleIcon moduleId={m.id} />
          <span className="min-w-0 flex-1"><span className="block font-semibold">{m.label}</span><span className={muted+' mt-1 block'}>{m.id === 'pdf-pages' && pdfMode ? <span id={`${uid}-pdf-mode`}>直接開啟：{pdfMode.label}</span> : moduleDescription(m.id)}</span>{!section && <span className="mt-1 block text-xs text-slateink dark:text-zinc-400">{catalogSectionFor(m.categoryId)?.label}</span>}</span>
          <ChevronRight size={18} className="shrink-0 text-slateink dark:text-zinc-400" aria-hidden="true" />
        </button>
      </li>)}</ul> : <div className="rounded-xl border border-dashed border-zinc-300 p-6 dark:border-zinc-700">
        <h2 className="font-semibold">找不到符合條件的工具</h2>
        {section ? <button type="button" className={control+' mt-4'} onClick={searchAll}>搜尋全部工具</button> : <p className={muted+' mt-2'}>換個關鍵字，或清除搜尋回分類。</p>}
      </div>}
    </>}
    {!section && <div className="space-y-2">
      <h2 className={muted+' font-semibold'}>常見搜尋</h2>
      <div role="group" aria-label="按用途搜尋" className="flex flex-wrap gap-1.5">
        {['匯入題庫','算百分比','摩斯轉文字','專注計時'].map(task => <button key={task} type="button" aria-pressed={query === task} onClick={() => setQuery(query === task ? '' : task)} className={control+' px-2.5 text-xs aria-pressed:border-gold aria-pressed:font-semibold'}>{task}</button>)}
      </div>
    </div>}
  </section>;
}
