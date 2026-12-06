import { createVersionedStorage } from './versionedStorage.js';
import { NAVIGATION } from '../registry/moduleRegistry.js';
export const PREFS_KEY = 'kairos_study_prefs_v3';
const domains = new Set(['workbench', 'catalog', ...NAVIGATION.map(n => n.id)]);
export const defaultPreferences = () => ({darkMode:true, activeTabId:null, activeDomain:'study'});
export function normalizePreferences(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (Object.hasOwn(value,'darkMode') && typeof value.darkMode !== 'boolean') return null;
  if (Object.hasOwn(value,'activeDomain') && !domains.has(value.activeDomain)) return null;
  if (Object.hasOwn(value,'activeTabId') && value.activeTabId !== null &&
      (typeof value.activeTabId !== 'string' || !value.activeTabId.trim())) return null;
  return {darkMode:value.darkMode ?? true, activeTabId:value.activeTabId ?? null, activeDomain:value.activeDomain ?? 'study'};
}
const preferencesStorage = createVersionedStorage({
  key:PREFS_KEY, normalize:normalizePreferences, defaults:defaultPreferences,
});
export function readPreferences(storage) {
  const {data,status} = preferencesStorage.read(storage);
  return {data,warning:['ready','missing'].includes(status) ? ''
    : '無法讀取主題與導覽設定，暫用預設。原設定未覆寫，題庫與工具資料保留。'};
}
export function writePreferences(storage, patch) {
  try {
    // Validate the partial change before merging; unknown fields are never stored.
    if (!normalizePreferences(patch)) return false;
    return preferencesStorage.write(storage,{...readPreferences(storage).data,...patch});
  } catch { return false; }
}
