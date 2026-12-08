const MiB = 1024 * 1024;
export const LIMITS = Object.freeze({ files: 12, fileBytes: 10 * MiB, allBytes: 32 * MiB, imagePixels: 24_000_000, allPixels: 60_000_000, side: 10000, rasterSide: 2480, outputBytes: 20 * MiB });
export const PAPERS = Object.freeze({ portrait: [595.28, 841.89], landscape: [841.89, 595.28] });
export class ImagePdfError extends Error {}
const fail = message => { throw new ImagePdfError(message); };
const invalid = () => fail('只支援有效的 JPG、PNG 圖片，不支援 HEIC 或動畫。');
const isSOF = m => [0xc0, 0xc1, 0xc2].includes(m);
export function validateBatch(files) {
  if (files.length < 1 || files.length > LIMITS.files) fail('一次可選 1–12 張圖片。');
  if (files.some(f => !Number.isSafeInteger(f.size) || f.size < 1 || f.size > LIMITS.fileBytes)) fail('每張圖片上限 10 MiB，不能選空檔。');
  if (files.reduce((n, file) => n + file.size, 0) > LIMITS.allBytes) fail('圖片總大小不能超過 32 MiB。');
}

export function inspectImage(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const n = bytes.length;
  let width, height, type;
  if (n >= 33 && [137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => bytes[i] === b)) {
    if (view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) invalid();
    width = view.getUint32(16); height = view.getUint32(20); type = 'image/png';
    let end = 8, chunks = 0, idat = false, done = false;
    while (end + 12 <= n && ++chunks <= 8192) {
      const length = view.getUint32(end), kind = view.getUint32(end + 4);
      if (length > n - end - 12 || kind === 0x6163544c || kind === 0x6663544c || kind === 0x66644154) invalid(); // APNG
      end += 12 + length;
      if (kind === 0x49444154) idat = true;
      if (kind === 0x49454e44) { done = length === 0 && end === n; break; }
    }
    if (!idat || !done) invalid();
  } else if (n >= 11 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[n - 2] === 0xff && bytes[n - 1] === 0xd9) {
    type = 'image/jpeg';
    let end = 2, scan = false;
    while (end + 4 < n) {
      if (bytes[end++] !== 0xff) invalid();
      while (bytes[end] === 0xff && end < n) end++;
      const marker = bytes[end++];
      if (end + 2 > n) invalid();
      const length = view.getUint16(end);
      if (length < 2 || end + length > n) invalid();
      if (isSOF(marker)) {
        if (width !== undefined || length < 8 || bytes[end + 2] !== 8) invalid();
        height = view.getUint16(end + 3); width = view.getUint16(end + 5);
      }
      if (marker === 0xda) { scan = true; break; }
      if (marker < 0xc0 || marker === 0xd8 || marker === 0xd9) invalid();
      end += length;
    }
    if (!scan) invalid();
  } else invalid();
  if (!width || !height) invalid();
  if (width > LIMITS.side || height > LIMITS.side || width * height > LIMITS.imagePixels) fail('單張圖片超出 2,400 萬像素或單邊 10,000 像素，請先縮小。');
  return { width, height, type };
}

export function fitOnPaper(width, height, paper) {
  const size = PAPERS[paper];
  if (!Array.isArray(size)) fail('請選擇 A4 直式或橫式。');
  const [pw, ph] = size, margin = 28.35;
  const scale = Math.min((pw - 2 * margin) / width, (ph - 2 * margin) / height);
  return { size, x: (pw - width * scale) / 2, y: (ph - height * scale) / 2, width: width * scale, height: height * scale };
}
