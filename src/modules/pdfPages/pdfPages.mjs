export const PDF_PAGE_LIMITS = Object.freeze({
  files: 6,
  fileBytes: 10 * 1024 * 1024,
  totalBytes: 24 * 1024 * 1024,
  pages: 100,
  outputBytes: 32 * 1024 * 1024,
});

export class PdfPagesError extends Error {}

export function validatePdfBatch(files, mode) {
  if (mode !== 'extract' && mode !== 'merge' && mode !== 'rotate' && mode !== 'delete' && mode !== 'number' && mode !== 'reorder') throw new PdfPagesError('請選擇 PDF 工具。');
  if (mode === 'merge' && files.length < 2) throw new PdfPagesError('請選擇至少兩份 PDF。');
  if (mode !== 'merge' && files.length !== 1) throw new PdfPagesError('請選擇一份 PDF。');
  if (files.length > PDF_PAGE_LIMITS.files) throw new PdfPagesError('一次最多處理 6 份 PDF。');
  let bytes = 0;
  for (const file of files) {
    if (!/\.pdf$/iu.test(file?.name || '') || !Number.isSafeInteger(file?.size) || file.size <= 0) {
      throw new PdfPagesError('只能使用非空的 PDF 檔案。');
    }
    if (file.size > PDF_PAGE_LIMITS.fileBytes) throw new PdfPagesError('每份 PDF 上限 10 MiB。');
    bytes += file.size;
  }
  if (bytes > PDF_PAGE_LIMITS.totalBytes) throw new PdfPagesError('檔案合計上限 24 MiB。');
}

export function validatePageCount(count) {
  if (!Number.isInteger(count) || count < 1) throw new PdfPagesError('PDF 沒有可用的頁面。');
  if (count > PDF_PAGE_LIMITS.pages) throw new PdfPagesError('最多處理 100 頁，請先分割 PDF。');
}

export function parsePdfRanges(text, count) {
  validatePageCount(count);
  if (typeof text !== 'string' || text.length > 800 || !text.trim()) throw new PdfPagesError('請輸入頁碼，例如 1, 3-5。');
  if (!/^[0-9,，\- \t]+$/u.test(text)) throw new PdfPagesError('請使用數字、逗號和連字號。');
  const indexes = [];
  const seen = new Set();
  for (const token of text.split(/[,，]/u)) {
    const match = /^([1-9][0-9]{0,2})(?:\s*-\s*([1-9][0-9]{0,2}))?$/u.exec(token.trim());
    if (!match) throw new PdfPagesError('頁碼格式有誤，例如 1, 3-5。');
    const start = Number(match[1]);
    const end = Number(match[2] || match[1]);
    if (end < start) throw new PdfPagesError('範圍的起始頁不能大於結束頁。');
    if (end > count) throw new PdfPagesError(`頁碼不可超過原檔的 ${count} 頁。`);
    for (let page = start; page <= end; page += 1) {
      if (seen.has(page)) throw new PdfPagesError(`第 ${page} 頁重複了。`);
      seen.add(page);
      indexes.push(page - 1);
    }
  }
  return indexes;
}

export function pagesAfterDeletion(ranges, count) {
  const text = typeof ranges === 'string' && ranges.length <= 800 ? ranges.normalize('NFKC') : ranges;
  const remove = new Set(parsePdfRanges(text, count));
  if (remove.size === count) throw new PdfPagesError('請保留至少一頁，不能刪掉全部頁面。');
  return Array.from({ length: count }, (_, index) => index).filter(index => !remove.has(index));
}

export function parseRotationSelection({allPages,ranges,rotation},count) {
  validatePageCount(count);
  if (![90,-90,180].includes(rotation)) throw new PdfPagesError('請選擇旋轉方向。');
  const text = typeof ranges === 'string' && ranges.length <= 800
    ? ranges.normalize('NFKC') : ranges;
  const indexes = allPages === true ? Array.from({length:count},(_,i)=>i) : parsePdfRanges(text,count);
  return new Set(indexes);
}

export function rotateAngle(original,rotation) {
  if (!Number.isSafeInteger(original) || original % 90 !== 0) {
    throw new PdfPagesError('頁面原有的旋轉角度無法讀取。');
  }
  return ((original % 360 + rotation) % 360 + 360) % 360;
}
