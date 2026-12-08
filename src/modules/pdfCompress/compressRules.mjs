import { PdfRasterError } from '../pdfImage/pdfRasterLimits.mjs';

export const MAX_COMPRESS_PAGES = 40;
export const QUALITIES = Object.freeze({normal:.84,small:.60});

export function validateCompressionPageCount(count) {
  if (!Number.isSafeInteger(count) || count < 1) throw new PdfRasterError('這份 PDF 沒有可讀取的頁面。');
  if (count > MAX_COMPRESS_PAGES) throw new PdfRasterError('PDF 超過 40 頁，請先分割。');
}

export function validateScanMetadata({info={},outline,attachments,layers,hasActions}) {
  if (info.EncryptFilterName) throw new PdfRasterError('這份 PDF 有加密保護，請保留原檔。');
  if (info.IsSignaturesPresent || info.IsAcroFormPresent || info.IsXFAPresent) {
    throw new PdfRasterError('這份 PDF 含有表單或簽章，請保留原檔。');
  }
  if (outline?.length || (attachments && Object.keys(attachments).length) || (layers && Object.keys(layers).length) || hasActions) {
    throw new PdfRasterError('這份 PDF 有書籤、附件、圖層或互動功能，不適合掃描壓縮。');
  }
}

export function compressionResult(original,output) {
  if (output >= original) return {smaller:false,savedPercent:0};
  return {smaller:true,savedPercent:Math.round((original-output)*10_000/original)/100};
}

export function formatFileSize(bytes) {
  return bytes >= 1024*1024 ? (bytes/(1024*1024)).toFixed(2)+' MiB' : bytes.toLocaleString('zh-TW')+' B';
}
