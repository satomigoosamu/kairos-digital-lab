import assert from 'node:assert/strict';
import test from 'node:test';
import {fileSize,imageOutputSize} from '../src/modules/imageCompress/imageCompress.mjs';
test('picture resize preserves proportions and does not upscale',()=>{
 assert.deepEqual(imageOutputSize(2400,1200,'1280'),{width:1280,height:640,changed:true});
 assert.deepEqual(imageOutputSize(200,300,'2048'),{width:200,height:300,changed:false});
 assert.deepEqual(imageOutputSize(300,3000,'2048'),{width:205,height:2048,changed:true});
});
test('original size cap and invalid values',()=>{
 assert.throws(()=>imageOutputSize(5000,3000,'keep'),/原尺寸太大/);
 assert.throws(()=>imageOutputSize(0,1,'keep'),/無法取得/);
 assert.throws(()=>imageOutputSize(10,11,'__proto__'),/無法取得/);
 assert.equal(fileSize(1048576),'1.00 MiB');
});
test('conversion remains downloadable even when output is larger; unchanged-size same-format compression does not',async()=>{
 const {imageResult}=await import('../src/modules/imageCompress/imageCompress.mjs');
 assert.deepEqual(imageResult('image/jpeg','image/png',80,120,false),{smaller:false,converted:true,usable:true});
 assert.deepEqual(imageResult('image/png','image/jpeg',80,80,false),{smaller:false,converted:true,usable:true});
 assert.deepEqual(imageResult('image/png','image/png',80,80,false),{smaller:false,converted:false,usable:false});
 assert.deepEqual(imageResult('image/jpeg','image/jpeg',80,80,true),{smaller:false,converted:false,usable:true});
 assert.deepEqual(imageResult('image/jpeg','image/jpeg',80,60,false),{smaller:true,converted:false,usable:true});
});
