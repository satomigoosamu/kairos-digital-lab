import { degrees, EncryptedPDFError, PDFDocument, StandardFonts } from 'pdf-lib';
import { PDF_PAGE_LIMITS, PdfPagesError, pagesAfterDeletion, parsePdfRanges, parseRotationSelection, rotateAngle, validatePageCount, validatePdfBatch } from './pdfPages.mjs';
import {drawPageNumber,numberingStart} from './pageNumbers.mjs';
import {reorderIndices} from './pageOrder.mjs';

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

export async function processPdfPages(files, { mode, ranges, rotation, allPages, startNumber, pageOrder, signal }) {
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
  let rotatedCount = 0, removedCount = 0;
  const firstNumber = mode === 'number' ? numberingStart(startNumber,totalPages) : null;
  const numberingFont = firstNumber!==null ? await output.embedFont(StandardFonts.Helvetica) : null;
  for (const pdf of parsed) {
    const toRotate = mode === 'rotate' ? parseRotationSelection({ allPages, ranges, rotation }, pdf.getPageCount()) : null;
    const indexes = mode === 'extract' ? parsePdfRanges(ranges, pdf.getPageCount())
      : mode === 'delete' ? pagesAfterDeletion(ranges, pdf.getPageCount())
      : mode === 'reorder' ? reorderIndices(pageOrder,pdf.getPageCount()) : pdf.getPageIndices();
    if (mode === 'delete') removedCount += pdf.getPageCount() - indexes.length;
    for (const index of indexes) stripNonRenderingKeys(pdf.getPage(index));
    // One copy pass per source preserves cross-page shared graphic resources.
    const pages = await output.copyPages(pdf, indexes);
    signal?.throwIfAborted();
    for (const [i, page] of pages.entries()) {
      signal?.throwIfAborted();
      stripNonRenderingKeys(page);
      if (toRotate?.has(indexes[i])) {
        page.setRotation(degrees(rotateAngle(page.getRotation().angle, rotation)));
        rotatedCount++;
      }
      output.addPage(page);
      if(numberingFont)drawPageNumber(page,numberingFont,firstNumber+i);
    }
  }
  const bytes = await output.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false });
  signal?.throwIfAborted();
  if (bytes.byteLength > PDF_PAGE_LIMITS.outputBytes) throw new PdfPagesError('輸出超過 32 MiB，請分批處理。');
  return { bytes, pageCount: output.getPageCount(), rotatedCount, removedCount };
}
