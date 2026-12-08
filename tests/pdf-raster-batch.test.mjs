import test from 'node:test';
import assert from 'node:assert/strict';
import { selectBatchPages, convertRasterBatch } from '../src/modules/pdfImage/rasterBatch.mjs';
test('select all 100 pages, or parse range in entered order with fullwidth digits',()=>{
 const all=selectBatchPages('all','',100);
 assert.equal(all.length,100);assert.equal(all[0],1);assert.equal(all.at(-1),100);
 assert.deepEqual(selectBatchPages('range','３， 1 - 2',3),[3,1,2]);
 for(const range of ['4','1-2,2','3-1','0','  ','1;+2'])assert.throws(()=>selectBatchPages('range',range,3));
 assert.throws(()=>selectBatchPages('all','',101));
});
test('one image at a time in order; cap leaves partial results and identifies next page',async()=>{
 let rendering=0;const called=[],written=[];
 const status=await convertRasterBatch([2,4,1],async page=>{
  assert.equal(++rendering,1);called.push(page);await Promise.resolve();rendering--;
  return {blob:new Blob(['abcd'],{type:'image/png'})};
 },new AbortController().signal,item=>written.push(item.page),7);
 assert.deepEqual(status,{completed:1,nextPage:4});
 assert.deepEqual(called,[2,4]);assert.deepEqual(written,[2]);
});
test('cancelled render never publishes a late image',async()=>{
 const request=new AbortController();const done=[];
 await assert.rejects(convertRasterBatch([3,2],async page=>{
  request.abort();return {blob:new Blob([String(page)])};
 },request.signal,item=>done.push(item)),error=>error.name==='AbortError');
 assert.deepEqual(done,[]);
});
