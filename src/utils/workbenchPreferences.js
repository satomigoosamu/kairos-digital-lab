import { createVersionedStorage } from './versionedStorage.js';
import { MODULES } from '../registry/moduleRegistry.js';
export const WORKBENCH_KEY = 'kairos_workbench_v1';
export const WORKBENCH_MODULES = MODULES.filter(m => m.surface === 'workspace');
const validIds = new Set(WORKBENCH_MODULES.map(m => m.id));
export const defaultWorkbench = () => ({ version: 1, pinnedModuleIds: ['study', 'g18-converter', 'g19-calculator', 'g17-focus'] });
export function normalizeWorkbench(value) {
  if (!value || value.version !== 1 || !Array.isArray(value.pinnedModuleIds)) return null;
  return { version: 1, pinnedModuleIds: [...new Set(value.pinnedModuleIds.filter(id => validIds.has(id)))] };
}
const workbenchStorage = createVersionedStorage({
  key: WORKBENCH_KEY, normalize: normalizeWorkbench, defaults: defaultWorkbench,
});
export function loadWorkbench(storage) {
  const { data, status } = workbenchStorage.read(storage);
  return { data, warning: ['missing', 'ready'].includes(status) ? ''
    : '無法讀取工作台設定，暫用預設。原有題庫與工具資料不受影響。' };
}
export function saveWorkbench(storage, data) {
  return workbenchStorage.write(storage, data);
}

// Presets reuse available tools; they do not create new capabilities or profiles.
export const WORKBENCH_PRESETS = Object.freeze([
  Object.freeze({ id: 'engineering', label: '工程', description: '個人化換算、基礎計算機、常用單位換算與番茄鐘。', ids: Object.freeze(['g18-converter', 'g19-calculator', 'engineering-legacy', 'g17-focus']) }),
  Object.freeze({ id: 'administration', label: '行政', description: '使用現有 Prompt 範本、題庫指令與番茄鐘；尚未加入獨立行政工具。', ids: Object.freeze(['g20-prompt', 'ai-question-bank', 'g17-focus']) }),
  Object.freeze({ id: 'learning', label: '學習', description: '題庫練習室、番茄鐘與 Prompt 範本。', ids: Object.freeze(['study', 'g17-focus', 'g20-prompt']) }),
]);
export function toggleWorkbenchModule(data, id) {
  const current = normalizeWorkbench(data);
  if (!current || !validIds.has(id)) return current;
  return {version:1, pinnedModuleIds:current.pinnedModuleIds.includes(id)
    ? current.pinnedModuleIds.filter(value=>value!==id) : [...current.pinnedModuleIds,id]};
}
export function moveWorkbenchModule(data, id, step) {
  const current=normalizeWorkbench(data);
  if (!current || ![-1,1].includes(step)) return current;
  const index=current.pinnedModuleIds.indexOf(id), target=index+step;
  if (index<0 || target<0 || target>=current.pinnedModuleIds.length) return current;
  const ids=[...current.pinnedModuleIds];[ids[index],ids[target]]=[ids[target],ids[index]];
  return {version:1,pinnedModuleIds:ids};
}
export function workbenchPreset(id) {
  const preset=WORKBENCH_PRESETS.find(p=>p.id===id);
  return preset ? {version:1,pinnedModuleIds:[...preset.ids]} : null;
}
