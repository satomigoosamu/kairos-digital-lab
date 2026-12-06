import { categoryById } from './unitDefinitions.js';
import { PRECISIONS, convert } from './conversionCore.js';
import { validPair, pairKey } from './converterStorage.js';

export const MAX_CONVERTER_BACKUP_BYTES = 256 * 1024;
const pairFields = p => ({ category:p.category, from:p.from, to:p.to, reference:p.reference });
export function validateConverterConfiguration(data) {
  const fail = () => { throw new Error('換算配置的版本、類別、單位、精度或紀錄無效，未進行還原。'); };
  if (!data || data.version !== 1 || !Array.isArray(data.pinned) ||
      data.pinned.some(id => typeof id !== 'string' || !categoryById(id)) ||
      new Set(data.pinned).size !== data.pinned.length || !PRECISIONS.includes(data.precision) ||
      !Array.isArray(data.shortcuts) || !Array.isArray(data.history) || data.history.length > 20) fail();
  if (data.shortcuts.some(p => !validPair(p)) || new Set(data.shortcuts.map(pairKey)).size !== data.shortcuts.length) fail();
  for (const h of data.history) {
    if (!validPair(h) || typeof h.raw !== 'string' || !Number.isFinite(h.at) || h.at < 0 || h.at > 8640000000000000 ||
        !convert(h.category,h.from,h.to,h.raw,h.reference).ok) fail();
  }
  return {version:1, pinned:[...data.pinned], precision:data.precision,
    shortcuts:data.shortcuts.map(pairFields), history:data.history.map(h=>({...pairFields(h),raw:h.raw,at:h.at}))};
}
export function serializeConverterBackup(data) {
  const raw = JSON.stringify({format:'kairos-converter-backup',version:1,exportedAt:new Date().toISOString(),converter:validateConverterConfiguration(data)},null,2);
  if (new TextEncoder().encode(raw).length > MAX_CONVERTER_BACKUP_BYTES) throw new Error('換算配置備份不可超過 256 KB。');
  return raw;
}
export function validateConverterBackup(raw) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).length > MAX_CONVERTER_BACKUP_BYTES) throw new Error('換算配置備份不可超過 256 KB。');
  let data;
  try { data=JSON.parse(raw); } catch { throw new Error('無法讀取 JSON 備份，未進行還原。'); }
  if (data?.format !== 'kairos-converter-backup' || data.version !== 1) throw new Error('請選擇支援的換算配置備份；其他備份請至對應工具還原。');
  return validateConverterConfiguration(data.converter);
}
