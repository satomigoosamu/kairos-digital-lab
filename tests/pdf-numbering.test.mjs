import test from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument,degrees,PDFName,PDFNumber} from 'pdf-lib';
import {numberingStart,numberingFrame} from '../src/modules/pdfPages/pageNumbers.mjs';
import {processPdfPages} from '../src/modules/pdfPages/processPdfPages.mjs';

test('starting number accepts full-width decimals and rejects invalid or overflowing ranges',()=>{
 assert.equal(numberingStart(' ００７ ',4),7);
 assert.equal(numberingStart('9999',1),9999);
 for(const s of ['', '0','-1','1.1','1e1','10 1','10000','9998','1'.repeat(200)])assert.throws(()=>numberingStart(s,4),/頁碼/);
});
test('visual bottom-center maps back into all page rotations and crop origins',()=>{
 const media={x:0,y:0,width:200,height:350}, crop={x:20,y:30,width:150,height:260};
 for(const [rotation,x,y] of [[0,90,44],[90,156,155],[180,100,276],[270,34,165]]){
  const frame=numberingFrame(media,crop,rotation,10);
  assert.deepEqual([frame.x,frame.y,frame.angle],[x,y,rotation]);
 }
 assert.throws(()=>numberingFrame(media,{x:350,y:30,width:10,height:12},0,10),/可見範圍/);
 assert.throws(()=>numberingFrame(media,{x:20,y:30,width:12,height:260},0,10),/放不下/);
 assert.throws(()=>numberingFrame(media,crop,45,10),/旋轉角度/);
});
async function pdfFixture(){
 const d=await PDFDocument.create();for(const n of [0,90,180,270]){
  const p=d.addPage([210,360]);p.setCropBox(10,20,190,310);p.setRotation(degrees(n));p.drawText('SYNTHETIC_BODY',{x:40,y:100,size:11});
 }
 return d;
}
test('creates a separate numbered PDF and preserves original visible boxes and rotations',async()=>{
 const src=await pdfFixture();const bytes=await src.save(),file=new File([bytes],'fixture.pdf');
 const result=await processPdfPages([file],{mode:'number',startNumber:'７'});
 assert.equal(result.pageCount,4);
 const after=await PDFDocument.load(result.bytes);
 assert.deepEqual(after.getPages().map(p=>p.getRotation().angle),[0,90,180,270]);
 assert.ok(after.getPages().every(p=>p.getCropBox().width===190&&p.getCropBox().x===10));
 const resources=after.getPages().every(p=>String(p.node.Resources()).includes('/Font'));
 assert.ok(resources);
 const original=await PDFDocument.load(await file.arrayBuffer());
 assert.deepEqual(original.getPages().map(p=>p.node.Contents().size()),[1,1,1,1]);
 await assert.rejects(processPdfPages([file],{mode:'number',startNumber:'9998'}),/頁碼/);
 src.getPage(0).node.set(PDFName.of('UserUnit'),PDFNumber.of(10));
 await assert.rejects(processPdfPages([new File([await src.save()],'scaled.pdf')],{mode:'number',startNumber:'1'}),/縮放/);
});
