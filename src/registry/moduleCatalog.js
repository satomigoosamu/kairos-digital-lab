import { CATEGORIES, MODULES } from './moduleRegistry.js';
import { pdfModeForSearch } from '../modules/pdfPages/pdfPageModes.mjs';
// Shared, public descriptions only. Search never reads project or user content.
export const MODULE_DETAILS = Object.freeze({
  tarot: { description: '78 張動態牌，免費抽單張或三張。', keywords: '免費 塔羅 抽牌 大阿爾克那 tarot 占卜' },
  zodiac: { description: '12 星座的今日與本週提醒。', keywords: '星座 運勢 黃道 牡羊 白羊 金牛 雙子 巨蟹 獅子 處女 天秤 天蠍 射手 摩羯 山羊 水瓶 雙魚 zodiac horoscope' },
  'qr-maker': { description: '把文字或網址轉成 QR Code，下載 PNG 或 SVG。', keywords: 'QR 二維碼 QR碼 條碼 網址 產生 二維條碼' },
  'pdf-pages': { description: '合併、擷取、旋轉、刪頁、重排或加頁碼。', keywords: 'PDF 合併 拆分 分割 頁數 抽頁 PDF旋轉 轉正 掃反 方向 merge split rotate PDF刪頁 刪頁 PDF刪除 PDF加頁碼 加頁碼 頁碼 編頁 重排頁面 PDF重排 PDF頁面排序 頁面重排' },
  'pdf-compress': { description: '縮小掃描版 PDF，不用上傳。', keywords: 'PDF 壓縮 PDF壓縮 縮小 掃描 compress' },
  'pdf-image': { description: '指定頁碼或全部轉成 PNG、JPG。', keywords: 'PDF 轉圖片 PDF轉圖 PDF 轉 JPG PDF 轉 PNG 匯出頁面' },
  'image-compress': { description: 'JPG、PNG 互轉、壓縮與縮尺寸。', keywords: '圖片壓縮 照片縮小 縮圖 縮尺寸 圖片轉檔 JPG轉PNG PNG轉JPG JPG JPEG PNG resize' },
  'image-pdf': { description: '多張 JPG、PNG 排序後合成一份 PDF。', keywords: '照片轉 PDF 圖片轉 PDF JPG JPEG PNG 掃描' },
  'sheet-tools': { description: 'CSV 與 Excel 互轉，可選要匯出的工作表。', keywords: 'CSV XLSX Excel 表格 工作表 試算表 轉檔' },
  organizer: { description: '寫備忘錄、排日曆及設定提醒。', keywords: '記事本 備忘錄 日曆 記事 交接 待辦 提醒 calendar notes' },
  'document-tools': { description: '抽出 PDF 文字、統計字數。', keywords: 'PDF 轉 TXT PDF轉文字 字數統計 文書 文件 工具' },
  'business-interest': { description: '試算單利、複利和到期金額。', keywords: '本金 利息 單利 複利 試算 計算 商業 compound interest' },
  'business-fee': { description: '試算抽成和固定費後的實收，或反推最低售價。', keywords: '手續費實收 平台抽成 收款 比例費 固定費 實際入帳 反推售價' },
  'business-offer': { description: '比較折扣、現折、第二件與多件組合的單價。', keywords: '折扣比價 第二件 多件優惠 組合價 實付 單件價 折數' },
  'business-margin': { description: '算單件毛利、毛利率、加價率與損益平衡銷量。', keywords: '毛利 毛利率 加價率 損益兩平 打平 固定成本 成本 售價 定價 margin markup break-even' },
  'text-lab': { description: '清除行尾空白、刪除空行，逐行比對兩段文字。', keywords: '文字整理 刪除空行 去空白 文字比對 文字差異 diff text cleanup' },
  study: { description: '匯入題庫、練習與模擬測驗，保留錯題及學習紀錄。', keywords: 'PDF TXT JSON 考試 錯題本 校正 續答 匯入題庫 做題 刷題 練習考題 exam quiz' },
  'morse-lab': { description: '用電碼樹、電路板及聽音辨識練習摩斯電碼，也能發報及轉換文字。', keywords: '摩斯密碼 電報 點劃 音訊 摩斯轉文字 文字轉摩斯 聽摩斯 Morse code SOS' },
  'engineering-legacy': { description: '即時換算長度、面積、質量、壓力與溫度。', keywords: '單位 長度 面積 質量 壓力 溫度 unit conversion' },
  'g18-converter': { description: '自選常用單位，收藏換算組合與紀錄。', keywords: '工程 壓力 風量 流量 流速 冷凍 溫度 換算 converter CFM RT' },
  'g19-calculator': { description: '處理四則、括號與百分比等基礎算式。', keywords: '加 減 乘 除 計算 百分比 算百分比 算折扣 calculator' },
  'ai-question-bank': { description: '組合可複製的題庫整理指令。', keywords: 'AI Prompt JSON 題庫 指令' },
  'g17-focus': { description: '安排專注與休息，切換工具時繼續計時。', keywords: '番茄鐘 計時 專注 休息 專注計時 倒數計時 timer pomodoro' },
});
export const CATALOG_MODULES = Object.freeze(MODULES.filter(m => m.surface === 'workspace' && m.status === 'implemented'));
const normalize = value => typeof value === 'string' ? value.normalize('NFKC').toLocaleLowerCase('en').trim() : '';
export function searchModules(query = '', categoryId = 'all') {
  const pdfMode = pdfModeForSearch(query);
  const terms = normalize(query).split(/\s+/u).filter(Boolean);
  return CATALOG_MODULES.filter(m => {
    if (categoryId !== 'all' && m.categoryId !== categoryId) return false;
    if (m.id === 'pdf-pages' && pdfMode) return true;
    const details = MODULE_DETAILS[m.id];
    const category = CATEGORIES.find(c => c.id === m.categoryId);
    const text = normalize([m.label, m.id, ...m.sourceTaskIds, category?.label, category?.english, details?.description, details?.keywords].join(' '));
    return terms.every(term => text.includes(term));
  });
}
