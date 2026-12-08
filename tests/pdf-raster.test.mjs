import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_BYTES, MAX_SIDE, MAX_PIXELS, validateFile, validateHeader, validatePage, imageScale, imagePlan } from '../src/modules/pdfImage/pdfRasterLimits.mjs';
test('PDF extension, byte and header constraints', () => {
 assert.doesNotThrow(()=>validateFile({name:'測試.PDF',size:MAX_BYTES}));
 for (const f of [{name:'x.pdf',size:0},{name:'x.svg',size:2},{name:'x.pdf',size:MAX_BYTES+1}])assert.throws(()=>validateFile(f));
 assert.doesNotThrow(()=>validateHeader(new TextEncoder().encode('\n%PDF-1.7')));
 assert.throws(()=>validateHeader(new TextEncoder().encode('not %PDF-WITHOUT-VERSION')),/有效/);
});
test('only pages inside supported documents may render', () => {
 assert.doesNotThrow(()=>validatePage(100,100));
 for (const [page,count] of [[1,101],[0,1],[2,1],[1,0],[1.5,10]])assert.throws(()=>validatePage(page,count));
});
test('raster scale preserves proportions and caps area and side', () => {
 assert.equal(imageScale(100,100),2);
 for(const [w,h] of [[6000,6000],[20000,100],[8000,11000]]){
  const scale=imageScale(w,h);
  assert.ok(Math.floor(w*scale)*Math.floor(h*scale)<=MAX_PIXELS);
  assert.ok(Math.floor(Math.max(w,h)*scale)<=MAX_SIDE);
 }
 for(const [w,h] of [[NaN,100],[0,1],[-1,1],[1e50,1]]) assert.throws(()=>imageScale(w,h));
});
test('canvas plan keeps all fractional page bounds inside its pixel budget', () => {
 for(const [w,h] of [[110.2,70.2],[595.303955,841.88977],[2000,2000],[7600,7000],[20000,100]]){
  const p=imagePlan(w,h);
  assert.ok(p.width*p.height<=MAX_PIXELS && p.width<=MAX_SIDE && p.height<=MAX_SIDE);
  assert.ok(p.width+1e-9>=w*p.scale && p.height+1e-9>=h*p.scale);
 }
});
