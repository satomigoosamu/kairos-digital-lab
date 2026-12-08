import { CATEGORIES, MODULES } from './moduleRegistry.js';
// Shared, public descriptions only. Search never reads project or user content.
export const MODULE_DETAILS = Object.freeze({
  inspection: { description: '勾選巡檢狀態、記下待追蹤事項，下載交接文字。', keywords: '巡檢 工程 查核 點檢 清單 值班 交接 待辦 checklist inspection handoff' },
  'text-lab': { description: '清除行尾空白、刪除空行，逐行比對兩段文字。', keywords: '文字整理 刪除空行 去空白 文字比對 文字差異 diff text cleanup' },
  study: { description: '匯入題庫、練習與模擬測驗，保留錯題及學習紀錄。', keywords: 'PDF TXT JSON 考試 錯題本 校正 續答 匯入題庫 做題 刷題 練習考題 exam quiz' },
  'morse-lab': { description: '用電碼樹、電路板及聽音辨識練習摩斯電碼，也能發報及轉換文字。', keywords: '摩斯密碼 電報 點劃 音訊 摩斯轉文字 文字轉摩斯 聽摩斯 Morse code SOS' },
  'engineering-legacy': { description: '即時換算長度、面積、質量、壓力與溫度。', keywords: '單位 長度 面積 質量 壓力 溫度 unit conversion' },
  'g18-converter': { description: '自選常用單位，收藏換算組合與紀錄。', keywords: '工程 壓力 風量 流量 流速 冷凍 溫度 換算 converter CFM RT' },
  'g19-calculator': { description: '處理四則、括號與百分比等基礎算式。', keywords: '加 減 乘 除 計算 百分比 算百分比 算折扣 calculator' },
  'ai-question-bank': { description: '組合可複製的題庫整理指令。', keywords: 'AI Prompt JSON 題庫 指令' },
  'g20-prompt': { description: '整理角色、任務、限制條件及輸出格式。', keywords: 'AI Prompt 提示詞 範本 指令 prompt builder' },
  'g17-focus': { description: '安排專注與休息，切換工具時繼續計時。', keywords: '番茄鐘 計時 專注 休息 專注計時 倒數計時 timer pomodoro' },
});
export const CATALOG_MODULES = Object.freeze(MODULES.filter(m => m.surface === 'workspace' && m.status === 'implemented'));
const normalize = value => typeof value === 'string' ? value.normalize('NFKC').toLocaleLowerCase('en').trim() : '';
export function searchModules(query = '', categoryId = 'all') {
  const terms = normalize(query).split(/\s+/u).filter(Boolean);
  return CATALOG_MODULES.filter(m => {
    if (categoryId !== 'all' && m.categoryId !== categoryId) return false;
    const details = MODULE_DETAILS[m.id];
    const category = CATEGORIES.find(c => c.id === m.categoryId);
    const text = normalize([m.label, m.id, ...m.sourceTaskIds, category?.label, category?.english, details?.description, details?.keywords].join(' '));
    return terms.every(term => text.includes(term));
  });
}
