import { PDFDocument } from 'pdf-lib';
import { LIMITS, validateBatch, inspectImage, fitOnPaper, ImagePdfError } from './imagePdf.mjs';

async function toJpeg(bytes, meta, signal) {
  const url = URL.createObjectURL(new Blob([bytes], { type: meta.type }));
  const image = new Image();
  let canvas;
  try {
    await new Promise((resolve, reject) => {
      const finish = (fn, value) => {
        signal?.removeEventListener('abort', cancel);
        image.onload = image.onerror = null;
        fn(value);
      };
      const cancel = () => finish(reject, new DOMException('Canceled', 'AbortError'));
      if (signal?.aborted) { cancel(); return; }
      signal?.addEventListener('abort', cancel, { once: true });
      image.onload = () => finish(resolve);
      image.onerror = () => finish(reject, new ImagePdfError('有一張圖片無法開啟，請換檔再試。'));
      image.src = url;
    });
    signal?.throwIfAborted();
    const [w,h] = [image.naturalWidth, image.naturalHeight]; // browser applies EXIF orientation
    if (!w || !h || w * h > LIMITS.imagePixels || Math.max(w,h) > LIMITS.side) throw new ImagePdfError('圖片尺寸不受支援。');
    const scale = Math.min(1, LIMITS.rasterSide / Math.max(w,h));
    canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new ImagePdfError('裝置記憶體不足，請減少圖片。');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .92));
    if (blob?.type !== 'image/jpeg') throw new ImagePdfError('無法壓縮圖片，請減少圖片後再試。');
    signal?.throwIfAborted();
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    if (canvas) canvas.width = canvas.height = 0;
    image.removeAttribute('src');
    URL.revokeObjectURL(url);
  }
}

export async function renderImagePdf(files, paper, signal, progress) {
  validateBatch(files);
  const pdf = await PDFDocument.create();
  let pixels = 0, rasterBytes = 0;
  for (const [index,file] of files.entries()) {
    signal?.throwIfAborted();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const info = inspectImage(bytes);
    pixels += info.width * info.height;
    if (pixels > LIMITS.allPixels) throw new ImagePdfError('這批圖片像素太多，請分批處理。');
    const jpeg = await toJpeg(bytes, info, signal);
    signal?.throwIfAborted();
    rasterBytes += jpeg.byteLength;
    if (rasterBytes > LIMITS.outputBytes) throw new ImagePdfError('產出超過 20 MiB，請減少圖片。');
    const embedded = await pdf.embedJpg(jpeg);
    const { size, ...position } = fitOnPaper(embedded.width, embedded.height, paper);
    pdf.addPage(size).drawImage(embedded, position);
    progress(index + 1);
  }
  const output = await pdf.save();
  signal?.throwIfAborted();
  if (output.byteLength > LIMITS.outputBytes) throw new ImagePdfError('產出超過 20 MiB，請減少圖片。');
  return output;
}
