import test from 'node:test';
import assert from 'node:assert/strict';
import { fitOnPaper, inspectImage, validateBatch } from '../src/modules/imagePdf/imagePdf.mjs';
const png = new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR0sAAAAASUVORK5CYII=', 'base64'));
test('image files must be supported raster data; PNG structure is checked', () => {
  assert.deepEqual(inspectImage(png), {width:1,height:1,type:'image/png'});
  assert.throws(() => inspectImage(png.subarray(0,-1)),/有效/);
  assert.throws(() => inspectImage(new TextEncoder().encode('<svg></svg>')),/有效/);
  const oversize=png.slice();new DataView(oversize.buffer).setUint32(16,10001);
  assert.throws(() => inspectImage(oversize),/像素/);
  const apng=png.slice();new DataView(apng.buffer).setUint32(37,0x6163544c);
  assert.throws(() => inspectImage(apng),/動畫/);
});
test('file count and byte limits checked before reading', () => {
  assert.doesNotThrow(() => validateBatch([{size:1}]));
  assert.throws(() => validateBatch(new Array(13).fill({size:1})),/12/);
  assert.throws(() => validateBatch([{size:0}]),/空檔/);
  assert.throws(() => validateBatch(new Array(4).fill({size:10*1024*1024})),/32 MiB/);
  assert.throws(() => validateBatch([{size:10*1024*1024+1}]),/10 MiB/);
});
test('A4 print margins fit and center images without cropping/stretching', () => {
 for(const paper of ['portrait','landscape'])for(const [w,h] of [[80,120],[120,80],[1000,1]]) {
  const box=fitOnPaper(w,h,paper);
  assert.ok(Math.abs(box.width/box.height-w/h)<1e-10);
  assert.ok(box.x>=28.34999&&box.y>=28.34999);
  assert.ok(Math.abs(box.x*2+box.width-box.size[0])<1e-10);
 }
 assert.throws(()=>fitOnPaper(5,5,'unknown'),/A4/);
});
