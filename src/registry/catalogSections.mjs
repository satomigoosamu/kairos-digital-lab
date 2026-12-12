// Presentation groups for the catalog only. Keep registry, storage and workbench IDs stable.
export const CATALOG_SECTIONS = Object.freeze([
  ['office','行政作業','PDF 轉檔、文書、記事本與日曆',['administration','documents']],
  ['learning','學習與考試','題庫、模擬考、摩斯電碼',['learning']],
  ['business','商業工具','利息、折扣比價、QR Code',['business']],
  ['engineering','工程技術','單位換算、基礎計算',['engineering']],
  ['ai','AI 生產力','題庫整理指令',['ai-productivity']],
  ['productivity','通用效率','番茄鐘與專注計時',['productivity']],
  ['fortune','命理與占卜','塔羅抽牌、星座運勢',['fortune']],
].map(([id,label,description,categoryIds])=>Object.freeze({id,label,description,categoryIds:Object.freeze(categoryIds)})));

export function catalogSectionFor(categoryId) {
  return CATALOG_SECTIONS.find(section => section.categoryIds.includes(categoryId));
}
