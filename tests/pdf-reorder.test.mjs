import test from 'node:test';
import assert from 'node:assert/strict';
import {degrees,PDFDocument} from 'pdf-lib';
import {reorderIndices,moveOriginalPage} from '../src/modules/pdfPages/pageOrder.mjs';
import {processPdfPages} from '../src/modules/pdfPages/processPdfPages.mjs';

test('moves the selected original page to the final one-based position without deleting others',()=>{
 const a=[1,2,3,4];
 assert.deepEqual(moveOriginalPage(a,4,1),[4,1,2,3]);
 assert.deepEqual(moveOriginalPage(a,1,4),[2,3,4,1]);
 assert.deepEqual(moveOriginalPage([4,1,2,3],1,3),[4,2,1,3]);
 assert.deepEqual(a,[1,2,3,4]);
 for(const pos of [0,5,'2',1.5])assert.throws(()=>moveOriginalPage(a,1,pos),/位置/);
 assert.throws(()=>moveOriginalPage(a,5,2),/原檔/);
});
test('only a full permutation of actual pages can be exported',()=>{
 assert.deepEqual(reorderIndices([3,1,2],3),[2,0,1]);
 for(const impossible of [[1,2],[1,1,3],[4,2,3],['1',2,3],[1,2,3,4],null])assert.throws(()=>reorderIndices(impossible,3),/每頁/);
 assert.throws(()=>reorderIndices(Array.from({length:101},(_,i)=>i+1),101),/100 頁/);
});
test('downloads a separate PDF in the chosen order, with angles and page boxes intact',async()=>{
 const src=await PDFDocument.create();
 for(let i=0;i<4;i++){const p=src.addPage([210+i*20,360]);p.setCropBox(15,20,190+i*20,310);p.setRotation(degrees(i*90));p.drawText('ORIGINAL '+(i+1),{x:40,y:140,size:11});}
 const file=new File([await src.save()],'source.pdf');
 const {bytes}=await processPdfPages([file],{mode:'reorder',pageOrder:[4,2,1,3]});
 const out=await PDFDocument.load(bytes);
 assert.deepEqual(out.getPages().map(p=>[p.getWidth(),p.getCropBox().width,p.getRotation().angle]),[[270,250,270],[230,210,90],[210,190,0],[250,230,180]]);
 assert.deepEqual((await PDFDocument.load(await file.arrayBuffer())).getPages().map(p=>p.getWidth()),[210,230,250,270]);
 await assert.rejects(processPdfPages([file],{mode:'reorder',pageOrder:[1,4,2,2]}),/每頁/);
});
