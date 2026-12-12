import PreferencesBackupControls from './components/shared/PreferencesBackupControls';
import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import {
  Plus,
  LayoutDashboard,
  LibraryBig,
  Moon,
  Sun,
  Edit3,
  Copy,
  Trash2,
  Check,
  BookMarked,
  UploadCloud,
  CalendarDays,
  StickyNote,
  Timer,
} from 'lucide-react';
import {
  getAllProjects,
  saveProject,
  deleteProjectById,
  loadPreferencesState,
  savePreferences,
  MAX_FREE_PROJECTS,
} from './utils/storage';
import ImportDrawer from './modules/study/ImportDrawer';
import BackupControls from './components/shared/BackupControls';
import { clearSession } from './utils/studyProgress';
import FooterBar from './components/shared/FooterBar';
import { KAIROS_CONFIG } from './config/links';
import ToolSwitcher from './components/shared/ToolSwitcher';
import Workbench from './modules/workbench/Workbench';
import QuickCalendar, { useQuickCalendar } from './modules/quickRail/QuickCalendar';
import QuickNotes from './modules/quickRail/QuickNotes';
import { railButton, railPanel } from './modules/quickRail/styles.js';
import ModuleCenter from './modules/catalog/ModuleCenter';
import { getModule } from './registry/moduleRegistry';
import { resolveDirectEntry } from './registry/directEntry.mjs';
import { DOMAINS, toolsForDomain, getModuleComponent } from './registry/moduleComponents';

// Registry adapters preserve the existing navigation and component lifetimes.
const APP_DOMAINS = [{ id: 'workbench', label: '我的工作台', icon: LayoutDashboard }, { id: 'catalog', label: '模組中心', icon: LibraryBig }, ...DOMAINS];
const ENGINEERING_TOOLS = toolsForDomain('engineering');
const AI_TOOLS = toolsForDomain('ai');
const StudyWorkspace = getModuleComponent('study');
const MorseWorkspace = getModuleComponent('morse-lab');
const FocusTimer = getModuleComponent('g17-focus');
const CATALOG_TOOLS = Object.freeze({
  text: getModuleComponent('text-lab'), organizer: getModuleComponent('organizer'),
  documents: getModuleComponent('document-tools'), business: getModuleComponent('business-interest'),
  'business-fee': getModuleComponent('business-fee'),
  'business-offer': getModuleComponent('business-offer'),
  'business-margin': getModuleComponent('business-margin'),
  qr: getModuleComponent('qr-maker'), 'pdf-pages': getModuleComponent('pdf-pages'), 'sheet-tools': getModuleComponent('sheet-tools'), 'image-pdf': getModuleComponent('image-pdf'), 'pdf-image': getModuleComponent('pdf-image'),
  'pdf-compress': getModuleComponent('pdf-compress'), 'image-compress': getModuleComponent('image-compress'),
});
const ArchiveInspection = lazy(() => import('./modules/inspection/InspectionWorkspace'));
const FOCUS_DOCK_KEY = 'kdl.focusDock.v1';
const hasInspectionDraft = () => { try { return localStorage.getItem('kdl.inspection.v1') !== null; } catch { return false; } };
const HelpCenterWorkspace = getModuleComponent('help-center');

export default function App() {
  const [activeDomain, setActiveDomain] = useState('study');
  const [projects, setProjects] = useState([]);
  const [toolLaunch, setToolLaunch] = useState(null);
  const [catalogReturn, setCatalogReturn] = useState(null);
  const [morseReload, setMorseReload] = useState(0);
  const [dockEnabled,setDockEnabled] = useState(() => { try { return localStorage.getItem(FOCUS_DOCK_KEY)==='true'; } catch { return false; } });
  const [dockWarning,setDockWarning] = useState('');
  const showDock=dockEnabled&&activeDomain!=='focus';
  const [quickPanel,setQuickPanel] = useState(null);
  const [timerActive,setTimerActive] = useState(false);
  const footerCoffee = useRef(null);
  const [quickTimerReadout,setQuickTimerReadout] = useState(null);
  const [calendarRequest,setCalendarRequest] = useState(0);
  const [notesRequest,setNotesRequest] = useState(0);
  const quickCalendarButton=useRef(null), quickTimerButton=useRef(null), quickNotesButton=useRef(null);
  const quickCalendarPanel=useRef(null), quickTimerPanel=useRef(null), quickNotesPanel=useRef(null);
  const quickCalendar=useQuickCalendar();
  useEffect(()=>{
    if (quickPanel==='calendar') quickCalendarPanel.current?.focus();
    else if (quickPanel==='timer') quickTimerPanel.current?.focus();
    else if (quickPanel==='notes') quickNotesPanel.current?.focus();
  },[quickPanel]);
  useEffect(()=>{
    if (!quickPanel) return;
    function dismissOutside(event) {
      const path=event.composedPath();
      const panel={timer:quickTimerPanel,calendar:quickCalendarPanel,notes:quickNotesPanel}[quickPanel]?.current;
      if ([panel,quickCalendarButton.current,quickTimerButton.current,quickNotesButton.current].some(node=>node&&path.includes(node))) return;
      // Dismiss without consuming the outside click or moving its focus.
      setQuickPanel(current=>current===quickPanel?null:current);
    }
    document.addEventListener('click',dismissOutside,true);
    return ()=>document.removeEventListener('click',dismissOutside,true);
  },[quickPanel]);
  function closeQuickPanel() {
    const trigger={timer:quickTimerButton,calendar:quickCalendarButton,notes:quickNotesButton}[quickPanel]?.current;
    setQuickPanel(null);
    trigger?.focus();
  }
  function closeQuickOnEscape(event) {
    if (event.key==='Escape' && !event.defaultPrevented) {
      event.preventDefault();
      closeQuickPanel();
    }
  }
  const isArchive=activeDomain==='catalog'&&toolLaunch?.toolId==='inspection-archive';
  const CatalogTool = toolLaunch?.domain === 'catalog' && Object.hasOwn(CATALOG_TOOLS,toolLaunch.toolId) ? CATALOG_TOOLS[toolLaunch.toolId] : null;
  const isMorseActive = activeDomain === 'study' && toolLaunch?.toolId === 'morse';
  const isStudyWorkspace = activeDomain === 'study' && !isMorseActive;
  const [activeTabId, setActiveTabId] = useState(null);
  const [darkMode, setDarkMode] = useState(true);
  const [preferenceWarning, setPreferenceWarning] = useState('');
  const currentPreferences = useRef(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const helpDialog = useRef(null);
  const catalogButton = useRef(null);
  const activeBankButton = useRef(null);
  const emptyBankImportButton = useRef(null);
  const restoreBankFocus = useRef(false);

  const [restoreVersion, setRestoreVersion] = useState(0);
  const [renamingId, setRenamingId] = useState(null);
  const [renameInput, setRenameInput] = useState('');

  useEffect(() => {
    const loaded = loadPreferencesState();
    const prefs = loaded.data;
    currentPreferences.current = prefs;
    setPreferenceWarning(loaded.warning);
    const isDark = prefs.darkMode !== undefined ? Boolean(prefs.darkMode) : true;
    setDarkMode(isDark);
    let followedDirectEntry = false;
    const applyDirectEntry = () => {
      if (window.location.hash === '#tool/tarot') {
        window.location.replace('/tarot-ink/');
        return true;
      }
      const entry = resolveDirectEntry(window.location.hash);
      if (entry?.staticPage) {
        window.location.replace(entry.staticPage);
        return true;
      }
      if (!entry) {
        if (followedDirectEntry && !window.location.hash) {
          followedDirectEntry = false;
          const fallback = currentPreferences.current.activeDomain;
          setQuickPanel(null);
          setActiveDomain(APP_DOMAINS.some(({ id }) => id === fallback) ? fallback : 'study');
          setToolLaunch(null);
          setCatalogReturn(null);
        }
        return false;
      }
      followedDirectEntry = true;
      setQuickPanel(null);
      setActiveDomain(entry.domain);
      setToolLaunch(entry.launch ?? null);
      setCatalogReturn(entry.resume ?? null);
      return true;
    };
    if (!applyDirectEntry() && APP_DOMAINS.some(({ id }) => id === prefs.activeDomain)) {
      setActiveDomain(prefs.activeDomain);
    }
    window.addEventListener('hashchange', applyDirectEntry);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    getAllProjects().then((list) => {
      setProjects(list);
      const validSaved = list.find((p) => p.id === prefs.activeTabId);
      setActiveTabId(validSaved ? validSaved.id : list[0]?.id || null);
    }).catch(() => alert("無法讀取本機資料，請確認瀏覽器儲存權限後重新整理。"));
    return () => window.removeEventListener('hashchange', applyDirectEntry);
  }, []);

  function persistPreferences(patch) {
    const next = {...currentPreferences.current,...patch};
    currentPreferences.current = next;
    setPreferenceWarning(savePreferences(next) ? '' : '主題或導覽設定未儲存，目前選擇僅保留在本頁。請檢查瀏覽器儲存空間或權限。');
  }
  function restorePortablePreferences(portable) {
    const next = {...portable,activeTabId};
    if (!savePreferences(next)) return false;
    clearDirectEntry();
    currentPreferences.current = next;
    setDarkMode(next.darkMode);
    document.documentElement.classList.toggle('dark',next.darkMode);
    setActiveDomain(next.activeDomain);
    setQuickPanel(null);
    setToolLaunch(null);
    setCatalogReturn(null);
    setPreferenceWarning('');
    return true;
  }
  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark',next);
    persistPreferences({darkMode:next});
  };

  function clearDirectEntry() {
    if (resolveDirectEntry(window.location.hash)) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
  const handleSelectDomain = (domainId) => {
    clearDirectEntry();
    setQuickPanel(null);
    setToolLaunch(null);
    setCatalogReturn(null);
    setActiveDomain(domainId);
    persistPreferences({ activeDomain: domainId });
  };

  const handleReturnToCatalog = () => {
    const resume = toolLaunch?.catalogReturn ?? null;
    handleSelectDomain('catalog');
    setCatalogReturn(resume);
    if (!resume) catalogButton.current?.focus();
  };

  const handleOpenModule = (id, pdfMode, resume) => {
    const module = getModule(id);
    if (!module || module.surface !== 'workspace') return;
    if (id === 'tarot') { window.location.assign('/tarot-ink/'); return; }
    if (module.staticPage) { window.location.assign(module.staticPage); return; }
    handleSelectDomain(module.legacyEntry.domain);
    setToolLaunch({ ...module.legacyEntry, pdfMode: id === 'pdf-pages' ? pdfMode : undefined, catalogReturn: resume });
  };

  function openQuickCalendar() {
    setQuickPanel(null);
    if (activeDomain==='catalog' && toolLaunch?.toolId==='organizer') {
      setCalendarRequest(value=>value+1);
      return;
    }
    handleSelectDomain('catalog');
    setToolLaunch({ ...getModule('organizer').legacyEntry, initialCalendar:true });
  }

  function openQuickNotes() {
    setQuickPanel(null);
    if (activeDomain==='catalog' && toolLaunch?.toolId==='organizer') {
      setNotesRequest(value=>value+1);
      return;
    }
    handleSelectDomain('catalog');
    setToolLaunch({ ...getModule('organizer').legacyEntry, initialNotes:true });
  }

  const handleSelectTab = (id) => {
    setActiveTabId(id);
    persistPreferences({ activeTabId: id });
  };

  const isLimitReached = projects.length >= MAX_FREE_PROJECTS;

  const handleOpenImport = () => {
    if (isLimitReached) {
      alert(`免費版最多可同時保留 ${MAX_FREE_PROJECTS} 個考試專案，請先刪除其中一個舊分頁再新增。`);
      return;
    }
    setIsImportOpen(true);
  };

  const handleCreateProject = async (newProj) => {
    if (projects.length >= MAX_FREE_PROJECTS) {
      alert(`免費版最多可同時保留 ${MAX_FREE_PROJECTS} 個考試專案。`);
      return;
    }
    const saved = await saveProject(newProj);
    setProjects((prev) => [...prev, saved]);
    handleSelectDomain('study');
    handleSelectTab(saved.id);
  };

  const handleUpdateProject = async (updatedProj) => {
    const saved = await saveProject(updatedProj);
    setProjects((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
    return saved;
  };

  const handleDuplicateProject = async (proj) => {
    if (isLimitReached) {
      alert(`免費版最多可同時保留 ${MAX_FREE_PROJECTS} 個考試專案，無法再複製。`);
      return;
    }
    const copy = {
      ...proj,
      id: `proj-${Date.now()}`,
      title: `${proj.title} (副本)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const saved = await saveProject(copy);
    restoreBankFocus.current = true;
    setProjects((prev) => [...prev, saved]);
    handleSelectTab(saved.id);
  };

  const handleDeleteProject = async (id) => {
    if (!confirm('刪除後無法復原，建議先匯出備份。確定刪除此專案？')) return;
    await deleteProjectById(id);
    try { clearSession(id); } catch { /* Project is already deleted. */ }
    const remaining = projects.filter((p) => p.id !== id);
    restoreBankFocus.current = true;
    setProjects(remaining);
    if (activeTabId === id) {
      handleSelectTab(remaining[0]?.id || null);
    }
  };

  const exitRename = () => {
    restoreBankFocus.current = true;
    setRenamingId(null);
  };

  const commitRename = async (proj) => {
    const trimmed = renameInput.trim();
    exitRename();
    if (!trimmed || trimmed === proj.title) return;
    await handleUpdateProject({ ...proj, title: trimmed });
  };

  const activeProject = projects.find((p) => p.id === activeTabId) || projects[0] || null;
  const activeProjectId = activeProject?.id;

  useEffect(() => {
    if (!restoreBankFocus.current) return;
    restoreBankFocus.current = false;
    if (isStudyWorkspace) (activeBankButton.current || emptyBankImportButton.current)?.focus();
  }, [activeProjectId, renamingId, isStudyWorkspace]);

  return (
    <div className={`flex min-h-screen flex-col bg-paper text-charcoal transition-colors dark:bg-obsidian dark:text-zinc-100 pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0`}>
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-obsidian-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-1.5 px-4 py-1.5 sm:gap-3 sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-3">
            <img src="/brand/kdl-mark-light.svg" alt="" width="32" height="32" className="h-8 w-8 shrink-0 dark:hidden" />
            <img src="/brand/kdl-mark-dark.svg" alt="" width="32" height="32" className="hidden h-8 w-8 shrink-0 dark:block" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-charcoal dark:text-zinc-100">
                  Kairos Digital Lab
                </span>
                <span className="hidden rounded border border-gold/50 bg-gold-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-charcoal dark:text-gold sm:inline">
                  WORKSPACE
                </span>
              </div>
              <p className="hidden font-mono text-[11px] text-slateink dark:text-zinc-400 sm:block">
                題庫練習室 · 工程換算 · AI 工具箱
              </p>
            </div>
          </div>

          <nav aria-label="工具分類" className="grid w-full grid-cols-3 items-center gap-x-1 rounded-xl border border-zinc-200 bg-paper p-0.5 dark:border-zinc-800 dark:bg-obsidian sm:flex sm:w-auto sm:flex-wrap sm:gap-1 sm:p-1">
            {APP_DOMAINS.map((domain) => {
              const Icon = domain.icon;
              const isCurrent = activeDomain === domain.id;
              return (
                <button
                  key={domain.id}
                  ref={domain.id === 'catalog' ? catalogButton : undefined}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={() => handleSelectDomain(domain.id)}
                  className={`flex min-h-11 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1 text-xs font-medium transition sm:min-h-0 sm:justify-start sm:gap-1.5 sm:px-3 sm:py-1.5 ${
                    isCurrent
                      ? 'bg-charcoal text-white shadow-sm dark:bg-gold dark:text-charcoal'
                      : 'text-slateink hover:text-charcoal dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {domain.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {isStudyWorkspace && activeProject && (
              <button
                type="button"
                onClick={handleOpenImport}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  isLimitReached
                    ? 'border border-zinc-300 bg-zinc-100 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400'
                    : 'bg-charcoal text-white hover:bg-zinc-800 dark:bg-gold dark:text-charcoal dark:hover:bg-gold-hover'
                }`}
              >
                <Plus className="h-3.5 w-3.5" />
                新增考試專案
                <span className="ml-0.5 font-mono text-[11px] opacity-80">
                  ({projects.length}/{MAX_FREE_PROJECTS})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleDarkMode}
              title={darkMode ? '切換至暖紙白日間模式' : '切換至深色專注考場模式'}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-paper text-slateink transition hover:border-gold hover:text-charcoal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian dark:text-zinc-300"
            >
              {darkMode ? <Sun className="h-4 w-4 text-gold" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {isStudyWorkspace && activeProject && (
          <div className="border-t border-zinc-100 bg-paper/70 dark:border-zinc-800/80 dark:bg-obsidian/60">
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 overflow-x-auto px-4 py-2 sm:px-6">
              <div role="group" aria-label="題庫工作區" className="flex items-center gap-1.5">
                {projects.map((proj) => {
                  const isActive = proj.id === activeProject?.id;
                  const isRenaming = renamingId === proj.id;

                  return (
                    <div
                      key={proj.id}
                      className={`flex shrink-0 items-center rounded-lg border text-xs transition ${
                        isActive
                          ? 'border-gold bg-white font-semibold text-charcoal shadow-sm dark:bg-obsidian-surface dark:text-zinc-100'
                          : 'border-transparent text-slateink hover:border-zinc-200 hover:bg-white/60 dark:text-zinc-400 dark:hover:border-zinc-800 dark:hover:bg-obsidian-surface/60'
                      }`}
                    >
                      {isRenaming ? (
                        <div className="flex items-center gap-1 px-3 py-1.5">
                          <BookMarked aria-hidden="true" className="h-3.5 w-3.5 text-gold" />
                          <input
                            type="text"
                            aria-label="分頁名稱"
                            autoFocus
                            value={renameInput}
                            onChange={(e) => setRenameInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.nativeEvent.isComposing) return;
                              if (e.key === 'Enter') commitRename(proj);
                              if (e.key === 'Escape') exitRename();
                            }}
                            className="w-36 rounded border border-gold bg-paper px-1.5 py-0.5 text-xs focus:outline-none dark:bg-obsidian"
                          />
                          <button
                            type="button"
                            aria-label="儲存分頁名稱"
                            onClick={() => commitRename(proj)}
                            className="text-emerald-600 hover:text-emerald-500"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            ref={isActive ? activeBankButton : undefined}
                            aria-pressed={isActive}
                            onClick={() => handleSelectTab(proj.id)}
                            className={`inline-flex min-h-9 items-center gap-2 rounded-lg py-1.5 pl-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold ${isActive ? 'pr-2' : 'pr-3'}`}
                          >
                            <BookMarked aria-hidden="true" className={`h-3.5 w-3.5 ${isActive ? 'text-gold' : 'text-zinc-400'}`} />
                            <span className="max-w-[180px] truncate">{proj.title}</span>
                            <span className="font-mono text-[11px] text-zinc-400">({proj.questions.length})</span>
                          </button>

                          {isActive && (
                            <div className="ml-1 flex items-center gap-1 border-l border-zinc-200 pl-1.5 pr-2 dark:border-zinc-700">
                              <button
                                type="button"
                                title="重新命名分頁"
                                onClick={() => {
                                  setRenamingId(proj.id);
                                  setRenameInput(proj.title);
                                }}
                                className="rounded p-0.5 text-zinc-400 hover:text-charcoal dark:hover:text-zinc-200"
                              >
                                <Edit3 className="h-3 w-3" aria-hidden="true" />
                              </button>
                              {!isLimitReached && (
                                <button
                                  type="button"
                                  title="複製專案與參數"
                                  onClick={() => handleDuplicateProject(proj)}
                                  className="rounded p-0.5 text-zinc-400 hover:text-charcoal dark:hover:text-zinc-200"
                                >
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                </button>
                              )}
                              <button
                                type="button"
                                title="刪除此考試分頁"
                                onClick={() => handleDeleteProject(proj.id)}
                                className="rounded p-0.5 text-zinc-400 hover:text-red-500"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {isLimitReached && (
                <span className="hidden shrink-0 font-mono text-[11px] text-gold sm:inline">
                  已達免費版上限 ({MAX_FREE_PROJECTS}/{MAX_FREE_PROJECTS})，刪除舊分頁即可新增
                </span>
              )}
            </div>
          </div>
        )}
      </header>

      {preferenceWarning && <p role="status" className="mx-auto w-full max-w-5xl px-4 py-3 text-sm text-slateink dark:text-zinc-300">{preferenceWarning}</p>}
      <nav aria-label="工作台快捷欄" className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-center gap-2 border-t border-zinc-200 bg-white px-3 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] dark:border-zinc-700 dark:bg-obsidian-surface lg:inset-x-auto lg:bottom-auto lg:left-3 lg:top-24 lg:w-14 lg:flex-col lg:gap-1 lg:rounded-xl lg:border lg:p-1">
        <button type="button" ref={quickCalendarButton} className={railButton+' relative'} aria-label="今日行程" aria-expanded={quickPanel==='calendar'} onClick={()=>setQuickPanel(current=>current==='calendar'?null:'calendar')}>
          <CalendarDays size={20} aria-hidden="true" /><span className="lg:sr-only">日曆</span>
          {quickCalendar.reminders.length>0&&<span className="inline-flex min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs text-charcoal" aria-label={`${quickCalendar.reminders.length} 則提醒`}>{quickCalendar.reminders.length}</span>}
        </button>
        <button type="button" ref={quickNotesButton} className={railButton} aria-label="便條提醒" aria-expanded={quickPanel==='notes'} aria-controls={quickPanel==='notes'?'quick-notes-panel':undefined} onClick={()=>setQuickPanel(current=>current==='notes'?null:'notes')}>
          <StickyNote size={20} aria-hidden="true" /><span className="lg:sr-only">便條</span>
        </button>
        {showDock&&<button type="button" ref={quickTimerButton} className={railButton} aria-label="快捷番茄鐘" aria-expanded={quickPanel==='timer'} onClick={()=>setQuickPanel(current=>current==='timer'?null:'timer')}>
          <Timer size={20} aria-hidden="true" /><span className="lg:sr-only">番茄鐘</span><span ref={setQuickTimerReadout} />
        </button>}
      </nav>
      {quickPanel==='calendar'&&<aside aria-label="今日行程與提醒" ref={quickCalendarPanel} tabIndex={-1} onKeyDown={closeQuickOnEscape} className={railPanel}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="font-semibold">今日行程</h2>
          <button type="button" className="min-h-11 rounded-lg px-2 text-sm focus-visible:outline focus-visible:outline-gold" onClick={closeQuickPanel}>關閉快捷面板</button>
        </div>
        <QuickCalendar summary={quickCalendar} onOpenCalendar={openQuickCalendar} />
      </aside>}
      {quickPanel==='notes'&&<aside id="quick-notes-panel" aria-labelledby="quick-notes-title" ref={quickNotesPanel} tabIndex={-1} onKeyDown={closeQuickOnEscape} className={railPanel}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
          <h2 id="quick-notes-title" className="font-semibold">便條提醒</h2>
          <button type="button" className="min-h-11 rounded-lg px-2 text-sm focus-visible:outline focus-visible:outline-gold" onClick={closeQuickPanel}>關閉快捷面板</button>
        </div>
        <QuickNotes summary={quickCalendar} onOpenNotes={openQuickNotes} />
      </aside>}
      <main className="flex-1 lg:pl-20">
        {activeDomain === 'catalog' && ((CatalogTool||isArchive) ? (
          <Suspense fallback={<p role="status">載入工具…</p>}>
            {isArchive ? <ArchiveInspection onBack={() => handleOpenModule('organizer', undefined, toolLaunch?.catalogReturn)} /> : <>
              {toolLaunch?.toolId==='organizer' && hasInspectionDraft() && <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6"><button className="text-sm underline" type="button" onClick={()=>setToolLaunch(current=>({...current,toolId:'inspection-archive'}))}>開啟舊巡檢草稿</button></div>}
              <CatalogTool key={toolLaunch?.pdfMode} initialMode={toolLaunch?.pdfMode} directView={toolLaunch?.organizerView} initialCalendar={toolLaunch?.initialCalendar} calendarRequest={calendarRequest} initialNotes={toolLaunch?.initialNotes} notesRequest={notesRequest} onBack={handleReturnToCatalog}
                coffeeBlocked={timerActive||!!quickPanel||isImportOpen}
                onFindCoffee={()=>{footerCoffee.current?.focus();footerCoffee.current?.scrollIntoView({block:'nearest'});}} />
            </>}
          </Suspense>
        ) : <ModuleCenter key={catalogReturn?.sectionId ?? 'catalog'} onOpenModule={handleOpenModule} resume={catalogReturn} />)}
        {activeDomain === 'workbench' && <Workbench onBrowseModules={() => handleSelectDomain('catalog')} onOpenModule={handleOpenModule} projectCount={projects.length} maxFreeProjects={MAX_FREE_PROJECTS} />}
        {isMorseActive && (
          <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6">
            <Suspense fallback={<p role="status">載入摩斯電碼…</p>}>
              <MorseWorkspace key={morseReload} theme={darkMode ? 'dark' : 'light'}
                onExit={handleReturnToCatalog} onReload={() => setMorseReload(v => v + 1)} />
            </Suspense>
          </div>
        )}
        {isStudyWorkspace && (
          activeProject ? (
            <StudyWorkspace key={`${activeProject.id}-${restoreVersion}`} project={activeProject} onSaveProject={handleUpdateProject} />
          ) : (
            <div className="mx-auto max-w-2xl px-4 py-7 text-center sm:px-6 sm:py-12">
              <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-obsidian-surface sm:p-10">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-gold/50 bg-gold-muted text-gold">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-bold text-charcoal dark:text-zinc-100">
                  還沒有題庫
                </h2>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slateink dark:text-zinc-400">
                  支援 PDF、JSON、TXT。題庫只存在此瀏覽器，不會上傳。
                </p>
                <button
                  type="button"
                  ref={emptyBankImportButton}
                  onClick={handleOpenImport}
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-charcoal px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-gold dark:text-charcoal dark:hover:bg-gold-hover"
                >
                  <Plus className="h-4 w-4" />
                  匯入題庫
                </button>
              </div>
            </div>
          )
        )}
        {activeDomain === 'engineering' && (
          <ToolSwitcher key={toolLaunch?.domain === 'engineering' ? toolLaunch.toolId : undefined} label="工程工具" tools={ENGINEERING_TOOLS} initialId={toolLaunch?.domain === 'engineering' ? toolLaunch.toolId : undefined} />
        )}
        {activeDomain === 'ai' && (
          <ToolSwitcher label="AI 工具" tools={AI_TOOLS} initialId={toolLaunch?.domain === 'ai' ? toolLaunch.toolId : undefined} theme={darkMode ? 'dark' : 'light'} />
        )}
        <div ref={quickTimerPanel} tabIndex={showDock && quickPanel==='timer'?-1:undefined} onKeyDown={showDock?closeQuickOnEscape:undefined}
          hidden={activeDomain !== 'focus' && !(showDock && quickPanel==='timer')}
          className={showDock?railPanel:'mx-auto max-w-3xl px-4 py-6 sm:px-6'}>
          {showDock&&<button type="button" className="min-h-11 rounded-lg px-2 text-sm focus-visible:outline focus-visible:outline-gold" onClick={closeQuickPanel}>關閉快捷面板</button>}
          {activeDomain==='focus' && <div className="mx-auto mb-3 max-w-md"><button type="button" aria-pressed={dockEnabled} onClick={()=>{
              const next=!dockEnabled;setDockEnabled(next);
              try{localStorage.setItem(FOCUS_DOCK_KEY,String(next));setDockWarning('');}catch{setDockWarning('瀏覽器未儲存快捷欄設定，這頁仍可使用。');}
            }} className="min-h-11 rounded-lg border border-zinc-300 px-3 text-sm dark:border-zinc-700">番茄鐘快捷欄</button>
            <p className="mt-1 text-xs text-slateink dark:text-zinc-400">開啟後：桌機左側、手機底部。切換頁面不會重啟計時。</p>
            {dockWarning && <p role="status" className="text-xs">{dockWarning}</p>}
          </div>}
          <FocusTimer compact={showDock} quickReadout={quickTimerReadout} onActivityChange={setTimerActive} onOpenFull={()=>handleSelectDomain('focus')} />
        </div>
        {isStudyWorkspace && (
          <section aria-label="題庫備份" className="border-t border-zinc-200 py-2 dark:border-zinc-800">
            <BackupControls onRestore={(list) => { setRestoreVersion(v => v + 1); setProjects(list); handleSelectTab(list[0]?.id || null); }} />
          </section>
        )}
      </main>

      <PreferencesBackupControls data={{darkMode,activeDomain}} onRestore={restorePortablePreferences} />
      <FooterBar coffeeButtonRef={footerCoffee} onOpenHelp={() => helpDialog.current.showModal()} />

      <dialog ref={helpDialog} aria-label="使用說明與 FAQ" className="max-h-[85vh] w-[calc(100%-2rem)] max-w-4xl overflow-auto rounded-2xl bg-paper p-0 text-charcoal backdrop:bg-black/60 dark:bg-obsidian dark:text-zinc-100">
        <HelpCenterWorkspace
          maxFreeProjects={MAX_FREE_PROJECTS}
          feedbackUrl={KAIROS_CONFIG.feedbackFormUrl}
          contactEmail={KAIROS_CONFIG.contactEmail}
          onClose={() => helpDialog.current.close()}
        />
      </dialog>

      <ImportDrawer
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onCreateProject={handleCreateProject}
      />
    </div>
  );
}
