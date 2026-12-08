import { qrcodegen } from './vendor/qrcodegen.mjs';

export const BYTE_LIMIT = 1200;
export const BORDER = 4;
const encoder = new TextEncoder();
const { QrCode, QrSegment } = qrcodegen;

export function byteLength(text) { return encoder.encode(text).length; }

export function createQr(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('請輸入文字或網址。');
  if (/[\uD800-\uDFFF]/u.test(text)) throw new Error('文字中有不完整的字元，請重新貼上。');
  const bytes = encoder.encode(text);
  if (bytes.length > BYTE_LIMIT) throw new Error(`內容最多 ${BYTE_LIMIT} 個位元組；中文和表情符號通常佔好幾個。`);
  const segments = /[^\x00-\x7F]/.test(text) ? [QrSegment.makeEci(26), QrSegment.makeBytes([...bytes])] : QrSegment.makeSegments(text);
  return QrCode.encodeSegments(segments, QrCode.Ecc.MEDIUM);
}

// The visitor's input is encoded in the modules; it is never interpolated into XML or attributes.
function rows(qr, visit) {
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size;) {
      if (!qr.getModule(x, y)) { x++; continue; }
      const start = x++;
      while (x < qr.size && qr.getModule(x, y)) x++;
      visit(start + BORDER, y + BORDER, x - start);
    }
  }
}

export function imageGeometry(qr) {
  let path = '';
  rows(qr, (x, y, width) => { path += `M${x} ${y}h${width}v1h-${width}z`; });
  return { size: qr.size + BORDER * 2, path };
}

export function imageSvg({ size, path }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path fill="#000" d="${path}"/></svg>`;
}

export function drawQr(canvas, qr) {
  const scale = Math.max(4, Math.ceil(720 / (qr.size + BORDER * 2)));
  const size = (qr.size + BORDER * 2) * scale;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器無法產生 PNG。');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#000';
  rows(qr, (x, y, width) => ctx.fillRect(x * scale, y * scale, width * scale, scale));
  return size;
}
