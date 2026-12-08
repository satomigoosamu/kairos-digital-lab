import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { BYTE_LIMIT, BORDER, byteLength, createQr, drawQr, imageGeometry, imageSvg } from '../src/modules/qr/qrTools.mjs';

test('the local MIT source matches its pinned vendored artifact', () => {
  const bytes = readFileSync(new URL('../src/modules/qr/vendor/qrcodegen.mjs', import.meta.url));
  assert.match(bytes.toString(), /Copyright \(c\) Project Nayuki\. \(MIT License\)/);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), 'c5b51d98064fc1e0a0fa833d8c6fe185d2ca8f29e1a06d32b062554ac49db1b7');
});

test('enforces real UTF-8 size, preserves text including spaces, and rejects empty or invalid UTF-16', () => {
  for (const value of ['', ' \n ', null]) assert.throws(() => createQr(value), /請輸入/);
  assert.throws(() => createQr('a\uD800'), /不完整/);
  assert.equal(byteLength('台灣😀'), 10);
  assert.doesNotThrow(() => createQr('台'.repeat(BYTE_LIMIT / 3)));
  assert.throws(() => createQr('台'.repeat(BYTE_LIMIT / 3) + 'a'), /位元組/);
  assert.notEqual(imageGeometry(createQr(' 中文 ')).path, imageGeometry(createQr('中文')).path);
  assert.notEqual(imageGeometry(createQr('https://example.test/a')).path, imageGeometry(createQr('https://example.test/b')).path);
});

test('SVG includes four blank modules and uses only generated geometry, not markup from the input', () => {
  const text = '<script>document.location="https://example.test"</script>';
  const qr = createQr(text);
  const geometry = imageGeometry(qr);
  assert.equal(geometry.size, qr.size + BORDER * 2);
  assert.match(geometry.path, /^M4 4h7v1h-7z/);
  assert.equal(qr.getModule(0, 0), true);
  const svg = imageSvg(geometry);
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(svg, /shape-rendering="crispEdges"/);
  assert.ok(!svg.includes('script'));
  assert.ok(!svg.includes('example.test'));
});

test('PNG canvas drawing uses the same matrix with integer pixel scaling and an opaque white border', () => {
  const qr = createQr('HELLO');
  const operations = [];
  const context = { fillStyle: '', fillRect(...coords) { operations.push([this.fillStyle, ...coords]); } };
  const canvas = { getContext(kind) { assert.equal(kind, '2d'); return context; } };
  const size = drawQr(canvas, qr);
  assert.equal(size, canvas.width);
  assert.equal(size, canvas.height);
  const scale = size / (qr.size + BORDER * 2);
  assert.ok(Number.isInteger(scale));
  assert.ok(size >= 720);
  assert.deepEqual(operations[0], ['#fff', 0, 0, size, size]);
  assert.deepEqual(operations[1], ['#000', BORDER * scale, BORDER * scale, 7 * scale, scale]);
  assert.throws(() => drawQr({ getContext: () => null }, qr), /PNG/);
});
