import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_COMPRESS_PAGES, validateCompressionPageCount, compressionResult, formatFileSize, validateScanMetadata } from '../src/modules/pdfCompress/compressRules.mjs';

test('scanned PDF compression limits the job before decoding pages',()=>{
 assert.equal(MAX_COMPRESS_PAGES,40);
 for(const count of [1,40])assert.doesNotThrow(()=>validateCompressionPageCount(count));
 for(const count of [0,41,1.5,NaN])assert.throws(()=>validateCompressionPageCount(count));
});
test('a larger or equal output is never offered as a compressed file',()=>{
 assert.deepEqual(compressionResult(1000,1000),{smaller:false,savedPercent:0});
 assert.deepEqual(compressionResult(1000,1001),{smaller:false,savedPercent:0});
 assert.deepEqual(compressionResult(1000,569),{smaller:true,savedPercent:43.1});
 assert.deepEqual(compressionResult(10000,9999),{smaller:true,savedPercent:0.01});
});
test('exact byte counts distinguish similarly sized files',()=>{
 assert.equal(formatFileSize(1234),'1,234 B');
 assert.equal(formatFileSize(1024*1024),'1.00 MiB');
});
test('scans with interactive document features are not flattened',()=>{
 assert.doesNotThrow(()=>validateScanMetadata({info:{}}));
 for(const x of [
  {info:{IsSignaturesPresent:true}},{info:{IsAcroFormPresent:true}},
  {info:{IsXFAPresent:true}},{info:{EncryptFilterName:'Standard'}},
  {outline:[{}]},{attachments:{file:{}}},{layers:{layer:{}}},{hasActions:true},
 ])assert.throws(()=>validateScanMetadata(x),/表單|加密|書籤|簽章|圖層|附件|互動/);
});
