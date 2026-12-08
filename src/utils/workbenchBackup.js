import { WORKBENCH_MODULES } from './workbenchPreferences.js';

export const MAX_WORKBENCH_BACKUP_BYTES = 256 * 1024;
const ids = new Set(WORKBENCH_MODULES.map(m => m.id));
const retired = new Set(['g20-prompt','inspection']);
function validateConfiguration(data, allowRetired = false) {
  if (!data || data.version !== 1 || !Array.isArray(data.pinnedModuleIds) ||
      data.pinnedModuleIds.some(id => typeof id !== 'string' || (!ids.has(id) && !(allowRetired && retired.has(id)))) ||
      new Set(data.pinnedModuleIds).size !== data.pinnedModuleIds.length) {
    throw new Error('工作台配置包含不支援的版本、未知或重複工具，未進行還原。');
  }
  // Allowlist fields; never restore arbitrary storage keys from a file.
  return { version: 1, pinnedModuleIds: data.pinnedModuleIds.filter(id=>ids.has(id)) };
}
export function serializeWorkbenchBackup(data) {
  return JSON.stringify({ format: 'kairos-workbench-backup', version: 1,
    exportedAt: new Date().toISOString(), workbench: validateConfiguration(data) }, null, 2);
}
export function validateWorkbenchBackup(raw) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).length > MAX_WORKBENCH_BACKUP_BYTES) {
    throw new Error('工作台配置備份不可超過 256 KB。');
  }
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error('無法讀取 JSON 備份，未進行還原。'); }
  if (data?.format !== 'kairos-workbench-backup' || data.version !== 1) {
    throw new Error('請選擇支援的工作台配置備份；學習備份請至學習工具還原。');
  }
  return validateConfiguration(data.workbench,true);
}
