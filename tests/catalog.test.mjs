import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_MODULES, MODULE_DETAILS, searchModules } from '../src/registry/moduleCatalog.js';
const ids = results => results.map(m=>m.id);
test('task shortcuts resolve to one existing tool and still respect category',()=>{
 for (const [q,id] of [['匯入題庫','study'],['摩斯轉文字','morse-lab'],['算百分比','g19-calculator'],['算折扣','g19-calculator'],['專注計時','g17-focus']]) {
  assert.deepEqual(ids(searchModules(q)),[id]);
 }
 assert.deepEqual(ids(searchModules('算折扣','learning')),[]);
});
test('catalog lists implemented workspace tools only and every tool has a description',()=>{
 assert.equal(CATALOG_MODULES.length,22);assert.ok(CATALOG_MODULES.every(m=>m.surface==='workspace' && m.status==='implemented' && MODULE_DETAILS[m.id]?.description));assert.ok(!ids(searchModules()).includes('help-center'));
});
test('search normalizes whitespace, case and full-width characters',()=>{
 assert.deepEqual(ids(searchModules('  ＰＲＯＭＰＴ   ')),['ai-question-bank']);
 assert.deepEqual(ids(searchModules('g18')),['g18-converter']);
 assert.deepEqual(ids(searchModules('PDF')),['study','document-tools','pdf-pages','pdf-image','pdf-compress','image-pdf']);
});
test('category and multiword queries intersect, without changing registry order',()=>{
 assert.deepEqual(ids(searchModules('','engineering')),['engineering-legacy','g18-converter','g19-calculator']);
 assert.deepEqual(ids(searchModules('AI prompt','ai-productivity')),['ai-question-bank']);
 assert.deepEqual(searchModules('PDF','engineering'),[]);
 assert.deepEqual(ids(searchModules('文字比對','documents')),['text-lab']);
 assert.deepEqual(ids(searchModules('日曆','administration')),['organizer']);
 assert.deepEqual(ids(searchModules('複利','business')),['business-interest']);
 assert.deepEqual(ids(searchModules('平台抽成','business')),['business-fee']);
 assert.deepEqual(ids(searchModules('多件優惠','business')),['business-offer']);
 assert.deepEqual(ids(searchModules('損益平衡','business')),['business-margin']);
 assert.deepEqual(ids(searchModules('二維碼','business')),['qr-maker']);
 assert.deepEqual(ids(searchModules('合併 PDF','documents')),['pdf-pages']);
 assert.deepEqual(ids(searchModules('PDF旋轉','documents')),['pdf-pages']);
 assert.deepEqual(ids(searchModules('PDF刪頁','documents')),['pdf-pages']);
 assert.deepEqual(ids(searchModules('PDF轉圖','documents')),['pdf-image']);
 assert.deepEqual(ids(searchModules('PDF壓縮','documents')),['pdf-compress']);
 assert.deepEqual(ids(searchModules('照片轉 PDF','documents')),['image-pdf']);
 assert.deepEqual(ids(searchModules('XLSX','documents')),['sheet-tools']);
});
test('empty categories and unmatched or special-character queries return safe empty results',()=>{
 for (const category of ['unknown']) assert.deepEqual(searchModules('',category),[]);
 for (const query of ['[.*]','<script>','not-an-existing-tool']) assert.deepEqual(searchModules(query),[]);
 assert.equal(searchModules('   ').length,22);
});
