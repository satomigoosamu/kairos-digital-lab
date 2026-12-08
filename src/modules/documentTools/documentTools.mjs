export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export const MAX_PDF_PAGES = 100;
export const MAX_PDF_TEXT_UNITS = 500_000;
export const MAX_COUNT_TEXT_UNITS = 20_000;

export class DocumentToolError extends Error {}

export function validatePdfFile(file) {
  if (!file?.size) throw new DocumentToolError('PDF 檔案是空的。');
  if (!/\.pdf$/iu.test(file.name)) throw new DocumentToolError('請選擇 PDF 檔。');
  if (file.size > MAX_PDF_BYTES) throw new DocumentToolError('PDF 超過 10 MiB，請先分割檔案。');
}

export function countText(text) {
  if (typeof text !== 'string' || text.length > MAX_COUNT_TEXT_UNITS) {
    throw new DocumentToolError('文字太長，請分段統計。');
  }
  if (!text) return { characters: 0, withoutSpaces: 0, lines: 0 };
  const normalized = text.replace(/\r\n?/gu, '\n');
  let characters = 0;
  let withoutSpaces = 0;
  const segments = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh-TW', { granularity: 'grapheme' }).segment(normalized)
    : normalized;
  for (const part of segments) {
    const char = typeof part === 'string' ? part : part.segment;
    characters += 1;
    if (!/^\s+$/u.test(char)) withoutSpaces += 1;
  }
  return { characters, withoutSpaces, lines: normalized.split('\n').length };
}

export async function extractPdfText(file, openPdf, { signal } = {}) {
  validatePdfFile(file);
  signal?.throwIfAborted();
  const data = await file.arrayBuffer();
  signal?.throwIfAborted();
  // PDF headers may appear after a short prefix; don't trust the supplied MIME type.
  if (!new TextDecoder().decode(data.slice(0, 1024)).includes('%PDF-')) {
    throw new DocumentToolError('這個檔案不是有效的 PDF。');
  }
  const task = openPdf(data);
  let destruction;
  const close = () => {
    destruction ??= Promise.resolve().then(() => task.destroy()).catch(() => {});
    return destruction;
  };
  signal?.addEventListener('abort', close, { once: true });
  try {
    const pdf = await task.promise;
    signal?.throwIfAborted();
    if (!Number.isInteger(pdf.numPages) || pdf.numPages < 1) throw new DocumentToolError('PDF 沒有可讀取的頁面。');
    if (pdf.numPages > MAX_PDF_PAGES) throw new DocumentToolError('PDF 超過 100 頁，請先分割檔案。');
    const pages = [];
    const emptyPages = [];
    let textUnits = 0;
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      signal?.throwIfAborted();
      let pageText;
      try {
        const { items } = await page.getTextContent();
        signal?.throwIfAborted();
        const chunks = [];
        for (const item of items) {
          if (typeof item.str !== 'string') continue;
          textUnits += item.str.length + Number(Boolean(item.hasEOL));
          if (textUnits > MAX_PDF_TEXT_UNITS) throw new DocumentToolError('擷取的文字太長，請先分割 PDF。');
          chunks.push(item.str);
          if (item.hasEOL) chunks.push('\n');
        }
        pageText = chunks.join('').trim();
      } finally {
        page.cleanup?.();
      }
      if (pageText) pages.push(pageText);
      else emptyPages.push(pageNumber);
    }
    if (!pages.length) throw new DocumentToolError('找不到可擷取的文字。若是掃描檔，請先用 OCR 辨識。');
    return { text: pages.join('\n\n'), pageCount: pdf.numPages, emptyPages };
  } finally {
    signal?.removeEventListener('abort', close);
    await close();
  }
}
