import { normalizePreferences } from './preferences.js';
export const MAX_PREFERENCES_BACKUP_BYTES = 16 * 1024;
function portable(value) {
  if (!value || typeof value.darkMode !== 'boolean' || typeof value.activeDomain !== 'string') throw new Error('主題或導覽設定無效，未進行還原。');
  const data = normalizePreferences({darkMode:value.darkMode,activeDomain:value.activeDomain});
  if (!data) throw new Error('主題或導覽設定無效，未進行還原。');
  return {darkMode:data.darkMode,activeDomain:data.activeDomain};
}
export function serializePreferencesBackup(value) {
  return JSON.stringify({format:'kairos-preferences-backup',version:1,exportedAt:new Date().toISOString(),preferences:portable(value)},null,2);
}
export function validatePreferencesBackup(raw) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).length > MAX_PREFERENCES_BACKUP_BYTES) throw new Error('主題與導覽備份不可超過 16 KB。');
  let data;
  try { data=JSON.parse(raw); } catch { throw new Error('無法讀取 JSON 備份，未進行還原。'); }
  if (data?.format !== 'kairos-preferences-backup' || data.version !== 1) throw new Error('請選擇支援的主題與導覽備份，其他備份請至對應工具還原。');
  return portable(data.preferences);
}
