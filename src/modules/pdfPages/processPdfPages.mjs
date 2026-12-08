import { EncryptedPDFError, PDFDocument } from 'pdf-lib';
import { PDF_PAGE_LIMITS, PdfPagesError, parsePdfRanges, validatePageCount, validatePdfBatch } from './pdfPages.mjs';

// Carry only known page rendering fields. Explicitly drop annotations (including links and
// widgets), page additional actions, transitions, article-bead chains and private page data.
const renderingPageKeys = new Set([
  '/Type', '/Parent', '/Resources', '/MediaBox', '/CropBox', '/BleedBox', '/TrimBox',
  '/ArtBox', '/Contents', '/Rotate', '/Group', '/UserUnit',
]);
function stripNonRenderingKeys(page) {
  for (const key of page.node.keys()) {
    if (!renderingPageKeys.has(String(key))) page.node.delete(key);
  }
}

export async function processPdfPages(files, { mode, ranges, signal }) {
  validatePdfBatch(files, mode);
  const parsed = [];
  let totalPages = 0;
  for (const [index, file] of files.entries()) {
    signal?.throwIfAborted();
    const data = await file.arrayBuffer();
    signal?.throwIfAborted();
    if (data.byteLength > PDF_PAGE_LIMITS.fileBytes ||
        !new TextDecoder().decode(data.slice(0, 1024)).includes('%PDF-')) {
      throw new PdfPagesError(`第 ${index + 1} 份檔案不是有效的 PDF。`);
    }
    let pdf;
    try {
      pdf = await PDFDocument.load(data, { updateMetadata: false });
    } catch (error) {
      if (error instanceof EncryptedPDFError || error?.message === new EncryptedPDFError().message) {
        throw new PdfPagesError(`第 ${index + 1} 份 PDF 有加密保護，請先在自己的裝置上解鎖。`);
      }
      throw new PdfPagesError(`第 ${index + 1} 份 PDF 無法讀取，請確認原檔能正常開啟。`);
    }
    signal?.throwIfAborted();
    const count = pdf.getPageCount();
    validatePageCount(count);
    totalPages += count;
    validatePageCount(totalPages);
    parsed.push(pdf);
  }
  const output = await PDFDocument.create({ updateMetadata: false });
  for (const pdf of parsed) {
    const indexes = mode === 'extract' ? parsePdfRanges(ranges, pdf.getPageCount()) : pdf.getPageIndices();
    for (const index of indexes) stripNonRenderingKeys(pdf.getPage(index));
    // One copy pass per source preserves cross-page shared graphic resources.
    const pages = await output.copyPages(pdf, indexes);
    signal?.throwIfAborted();
    for (const page of pages) {
      stripNonRenderingKeys(page);
      output.addPage(page);
    }
  }
  const bytes = await output.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false });
  signal?.throwIfAborted();
  if (bytes.byteLength > PDF_PAGE_LIMITS.outputBytes) throw new PdfPagesError('輸出超過 32 MiB，請分批處理。');
  return { bytes, pageCount: output.getPageCount() };
}
