export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_PAGES = 100;
export const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
export const MAX_SIDE = 2400;
export const MAX_PIXELS = 4_000_000;
export const FORMATS = Object.freeze({ png: 'image/png', jpg: 'image/jpeg' });
export class PdfRasterError extends Error {}

export function validateFile(file) {
  if (!file || !Number.isSafeInteger(file.size) || file.size < 1 || !/\.pdf$/iu.test(file.name)) {
    throw new PdfRasterError('請選擇有效的 PDF。');
  }
  if (file.size > MAX_BYTES) throw new PdfRasterError('PDF 超過 10 MiB，請先分割。');
}
export function validateHeader(bytes) {
  if (!/%PDF-\d\.\d/u.test(new TextDecoder().decode(bytes.subarray(0,1024)))) {
    throw new PdfRasterError('這個檔案不是有效的 PDF。');
  }
}
export function validatePage(page, count) {
  if (!Number.isInteger(count) || count < 1) throw new PdfRasterError('這份 PDF 沒有可讀取的頁面。');
  if (count > MAX_PAGES) throw new PdfRasterError('PDF 超過 100 頁，請先分割。');
  if (!Number.isInteger(page) || page < 1 || page > count) throw new PdfRasterError('頁碼超出範圍。');
}

export function imageScale(width, height) {
  if (![width,height].every(n => Number.isFinite(n) && n > 0)) throw new PdfRasterError('這頁的尺寸無法讀取。');
  const scale = Math.min(2, MAX_SIDE/width, MAX_SIDE/height, Math.sqrt(MAX_PIXELS/width/height));
  if (!Number.isFinite(scale) || scale <= 0 || width*scale < 1 || height*scale < 1) {
    throw new PdfRasterError('這頁的比例不受支援。');
  }
  return scale;
}

export function imagePlan(width, height) {
  let scale = imageScale(width,height);
  const w = Math.ceil(width*scale), h = Math.ceil(height*scale);
  if (w <= MAX_SIDE && h <= MAX_SIDE && w*h <= MAX_PIXELS) return {scale,width:w,height:h};
  const tw = Math.floor(width*scale), th = Math.floor(height*scale);
  scale = Math.min(scale,tw/width,th/height);
  return {scale,width:tw,height:th};
}
