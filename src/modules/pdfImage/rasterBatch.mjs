import { parsePdfRanges } from '../pdfPages/pdfPages.mjs';
import { validatePage, PdfRasterError } from './pdfRasterLimits.mjs';

export const MAX_BATCH_BYTES = 64 * 1024 * 1024;

export function selectBatchPages(mode, range, count) {
  validatePage(1,count);
  if (mode === 'all') return Array.from({length:count},(_,i) => i+1);
  if (mode === 'range') return parsePdfRanges(range.normalize('NFKC'),count).map(i => i+1);
  throw new PdfRasterError('請選擇指定頁或全部頁面。');
}

export async function convertRasterBatch(pages, render, signal, onPage, maxBytes = MAX_BATCH_BYTES) {
  let bytes = 0, completed = 0;
  for(const page of pages) {
    signal.throwIfAborted();
    const output = await render(page);
    signal.throwIfAborted();
    if (bytes + output.blob.size > maxBytes) return {completed, nextPage: page};
    bytes += output.blob.size;
    completed++;
    onPage({ page, blob:output.blob });
  }
  return {completed,nextPage:null};
}
