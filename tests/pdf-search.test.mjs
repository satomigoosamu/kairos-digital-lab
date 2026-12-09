import assert from 'node:assert/strict';
import test from 'node:test';
import {searchModules} from '../src/registry/moduleCatalog.js';

test('six exact PDF task searches return the page organizer as a result',()=>{
 for(const query of [' PDF　合併 ','pdf抽頁','PDF 旋轉','ＰＤＦ　刪頁','PDF加頁碼','PDF 重排']){
  assert.ok(searchModules(query).some(m=>m.id==='pdf-pages'),query);
  assert.ok(!searchModules(query,'engineering').some(m=>m.id==='pdf-pages'),query);
 }
});
test('exact, normalized aliases select only an allowed PDF mode',async()=>{
 const {pdfModeForSearch,initialPdfMode}=await import('../src/modules/pdfPages/pdfPageModes.mjs');
 for(const [query,mode] of [['合併PDF','merge'],['pdf抽頁','extract'],['PDF　旋轉','rotate'],[' ＰＤＦ 刪頁 ','delete'],['PDF加頁碼','number'],['PDF重排','reorder']]){
  assert.equal(pdfModeForSearch(query)?.id,mode,query);
  assert.equal(initialPdfMode(mode),mode);
 }
 for(const q of ['PDF','圖片轉PDF','PDF壓縮','PDF轉圖片','PDF刪頁不保留','PDF 重排 刪頁','__proto__',''])assert.equal(pdfModeForSearch(q),null,q);
 assert.equal(initialPdfMode('__proto__'),'merge');
});
