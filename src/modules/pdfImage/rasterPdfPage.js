import { AnnotationMode, getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { FORMATS, imagePlan, MAX_IMAGE_BYTES, PdfRasterError, validateFile, validateHeader, validatePage } from './pdfRasterLimits.mjs';

GlobalWorkerOptions.workerSrc = workerUrl;

export async function openRasterDocument(file, signal) {
  validateFile(file);
  const bytes = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  validateHeader(bytes);
  const task = getDocument({
    data: bytes,
    isEvalSupported: false, enableXfa: false, stopAtErrors: true, isOffscreenCanvasSupported: false,
    maxImageSize: 32_000_000, canvasMaxAreaInBytes: 24_000_000,
  });
  let destruction;
  const close = () => {
    destruction ??= Promise.resolve().then(() => task.destroy()).catch(() => {});
    return destruction;
  };
  signal.addEventListener('abort', close, { once:true });
  try {
    signal.throwIfAborted();
    const pdf = await task.promise;
    signal.throwIfAborted();
    validatePage(1,pdf.numPages);
    return { pdf, close };
  } catch(error) {
    await close();
    if (error?.name === 'PasswordException') throw new PdfRasterError('這份 PDF 有密碼，請先另存成未加密的 PDF。');
    throw error;
  } finally {
    signal.removeEventListener('abort', close);
  }
}

export async function rasterPdfPage(pdf, number, format, signal, { jpegQuality = .92 } = {}) {
  validatePage(number,pdf.numPages);
  if (!Object.hasOwn(FORMATS, format)) throw new PdfRasterError('請選擇 PNG 或 JPG。');
  signal.throwIfAborted();
  const page = await pdf.getPage(number);
  const canvas = document.createElement('canvas');
  try {
    signal.throwIfAborted();
    const view = page.getViewport({scale:1});
    const plan = imagePlan(view.width,view.height);
    // Let PDF.js apply its viewport transform once; an extra rounding transform distorted WebKit output.
    const vp = page.getViewport({scale:plan.scale});
    canvas.width = plan.width;
    canvas.height = plan.height;
    const ctx = canvas.getContext('2d',{willReadFrequently:true});
    if (!ctx) throw new PdfRasterError('裝置無法繪製圖片，請關閉其他分頁後重試。');
    const task = page.render({canvasContext:ctx, viewport:vp, annotationMode:AnnotationMode.DISABLE,
      background:'#fff'});
    const cancel = () => task.cancel();
    signal.addEventListener('abort',cancel,{once:true});
    try { await task.promise; } finally { signal.removeEventListener('abort',cancel); }
    signal.throwIfAborted();
    const type = FORMATS[format];
    const blob = await new Promise(resolve => canvas.toBlob(resolve,type,type === 'image/jpeg' ? jpegQuality : undefined));
    signal.throwIfAborted();
    if (!blob || blob.type !== type || !blob.size) throw new PdfRasterError('這頁無法轉成圖片。');
    if (blob.size > MAX_IMAGE_BYTES) throw new PdfRasterError('圖片超過 12 MiB，請改選 JPG。');
    return { blob, width:canvas.width, height:canvas.height };
  } finally {
    canvas.width = canvas.height = 0;
    page.cleanup();
  }
}
