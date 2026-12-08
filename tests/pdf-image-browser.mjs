import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { cjkPdfGzip } from './fixtures/pdf-raster-cjk.mjs';
import { readFile,writeFile } from 'node:fs/promises';
import { chromium,webkit,devices } from 'playwright';
import { PDFDocument, degrees, rgb } from 'pdf-lib';
import { encryptedBase64 } from './fixtures/pdf-raster-encrypted.mjs';

const mobileWebkit=process.env.KDL_WEBKIT==='1';
const staticDir=process.env.KDL_STATIC_DIR||'dist';
const browser=await (mobileWebkit?webkit:chromium).launch({headless:true,...(!mobileWebkit&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const pdf=await PDFDocument.create();
// Asymmetric mark plus fractional page dimensions protect the WebKit viewport path.
const red=pdf.addPage([110.2,70.2]);red.drawRectangle({x:8,y:48,width:22,height:15,color:rgb(.92,.04,.07)});
const green=pdf.addPage([150,90]);green.setRotation(degrees(90));green.drawRectangle({x:0,y:0,width:150,height:90,color:rgb(.03,.62,.14)});
const blue=pdf.addPage([2000,2000]);blue.drawRectangle({x:0,y:0,width:2000,height:2000,color:rgb(.02,.09,.88)});
const payload={name:'秘密測試-kdl-pdfimg-canary.pdf',mimeType:'application/pdf',buffer:Buffer.from(await pdf.save())};
const wrong={name:'錯誤.pdf',mimeType:'application/pdf',buffer:Buffer.from('not a PDF')};
const locked={name:'locked.pdf',mimeType:'application/pdf',buffer:Buffer.from(encryptedBase64,'base64')};
const big=await PDFDocument.create();
for(let i=0;i<101;i++) big.addPage([100,100]);
const overPages={name:'over-pages.pdf',mimeType:'application/pdf',buffer:Buffer.from(await big.save())};

try {
 for (const width of mobileWebkit?[390]:[320,390,1440]){
  const p=await browser.newPage({...(mobileWebkit?devices['iPhone 13']:{}),viewport:{width,height:780},acceptDownloads:true});
  const errors=[],outbound=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.postData()||r.method()!=='GET'||r.url().includes('kdl-pdfimg-canary'))outbound.push(r.url());});
  if(mobileWebkit){
   const header=(await readFile(staticDir+'/_headers','utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
   await p.route('https://kdl.test/**',route=>{
    const path=new URL(route.request().url()).pathname;
    const suffix=path==='/'?'/index.html':path;
    if(!/^\/(?:index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(suffix))return route.fulfill({status:404});
    return route.fulfill({path:staticDir+suffix,headers:path==='/'?{'content-security-policy':header}:{}});
   });
  }
  // Lower-level automation cannot select a native iOS share target. Verify only that the
  // app hands individual Files to the OS from a user click, with the per-file alternative.
  await p.addInitScript(()=>{
   window.kdlSheetAvailable=true;window.kdlSheetClose=false;
   Object.defineProperty(navigator,'canShare',{configurable:true,value:({files})=>window.kdlSheetAvailable&&files.every(file=>file instanceof File)});
   Object.defineProperty(navigator,'share',{configurable:true,value:async({files})=>{
    if(window.kdlSheetClose)throw new DOMException('User cancelled','AbortError');
    window.kdlSharePayload=await Promise.all(files.map(async f=>[f.name,f.type,...new Uint8Array(await f.slice(0,3).arrayBuffer())]));
   }});
  });
  await p.goto(mobileWebkit?'https://kdl.test/':process.env.BASE_URL||'http://127.0.0.1:5173');
  const btn=name=>p.getByRole('button',{name,exact:true});
  const dl=name=>p.getByRole('link',{name,exact:true});
  const file=p.locator('#kdl-pdf-image-file'), page=p.getByLabel('頁碼',{exact:true}), format=p.getByLabel('格式',{exact:true});
  await btn('模組中心').click();
  await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('PDF轉圖');
  await btn('開啟PDF 轉圖片').click();
  await p.getByRole('heading',{name:'PDF 轉圖片',exact:true}).waitFor();
  async function download(name,signature,w,h,color,asymmetric=false){
   const [d]=await Promise.all([p.waitForEvent('download'),dl(name).click()]);
   const bytes=await readFile(await d.path());
   assert.deepEqual([...bytes.subarray(0,signature.length)],signature);
   const info=await p.evaluate(async ({src,asymmetric})=>{
     const img=new Image();img.src=src;await img.decode();
     const c=document.createElement('canvas');c.width=c.height=1;const ctx=c.getContext('2d');
     const sample=(x,y)=>{
       const cx=Math.floor(img.naturalWidth*x),cy=Math.floor(img.naturalHeight*y);
       ctx.drawImage(img,cx,cy,1,1,0,0,1,1);
       return [...ctx.getImageData(0,0,1,1).data];
     };
     return [img.naturalWidth,img.naturalHeight,asymmetric?sample(.17,.20):sample(.55,.55),sample(.17,.80)];
   },{src:'data:'+(name.includes('PNG')?'image/png':'image/jpeg')+';base64,'+bytes.toString('base64'),asymmetric});
   assert.deepEqual(info.slice(0,2),[w,h]);
   const channel=info[2];assert.ok(channel[color]>130&&channel.filter((_,i)=>i<3&&i!==color).every(x=>x<75));
   if(asymmetric)assert.ok(info[3].slice(0,3).every(value=>value>240));
   if(process.env.KDL_RASTER_EVIDENCE&&name==='下載 JPG')await writeFile(process.env.KDL_RASTER_EVIDENCE,bytes);
  }
  await file.setInputFiles(payload);
  await p.getByRole('img',{name:'第 1 頁預覽',exact:true}).waitFor();
  await download('下載 PNG',[137,80,78,71,13,10,26,10],221,141,0,true);
  await format.selectOption('jpg');
  await page.selectOption('2');
  await p.getByRole('img',{name:'第 2 頁預覽',exact:true}).waitFor();
  await download('下載 JPG',[255,216,255],180,300,1);
  await page.selectOption('3');
  await p.getByRole('img',{name:'第 3 頁預覽',exact:true}).waitFor();
  await download('下載 JPG',[255,216,255],2000,2000,2);
  // The mostly white CJK fixture catches flipped/cropped groups that a full-page solid color cannot detect.
  await format.selectOption('png');
  const embeddedCjk={name:'synthetic-cjk.pdf',mimeType:'application/pdf',buffer:gunzipSync(Buffer.from(cjkPdfGzip,'base64'))};
  for(let attempt=0;attempt<(mobileWebkit?3:1);attempt++){
   await file.setInputFiles(embeddedCjk);
   await p.getByRole('img',{name:'第 1 頁預覽',exact:true}).waitFor();
   const [downloaded]=await Promise.all([p.waitForEvent('download'),dl('下載 PNG').click()]);
   const data=await readFile(await downloaded.path());
   const densities=await p.evaluate(async data=>{
    const img=new Image(); img.src=data; await img.decode();
    const c=document.createElement('canvas'); c.width=img.naturalWidth; c.height=img.naturalHeight;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
    // PDF coordinates in points from independent text/layout inspection.
    return [[167,121,22,16],[113,39,22,16],[90,175,22,17],[113,789,22,16]].map(([x,y,w,h])=>{
     const sx=c.width/595.304,sy=c.height/841.89;
     const a=ctx.getImageData(Math.round(x*sx),Math.round(y*sy),Math.round(w*sx),Math.round(h*sy)).data;
     let ink=0;for(let i=0;i<a.length;i+=4)if(a[i]<180&&a[i+1]<180&&a[i+2]<180)ink++;
     return ink/(a.length/4);
    });
   },'data:image/png;base64,'+data.toString('base64'));
   assert.ok(densities.every(n=>n>.02&&n<.75),'CJK layout: '+JSON.stringify(densities));
   if(process.env.KDL_RASTER_CJK_EVIDENCE)await writeFile(process.env.KDL_RASTER_CJK_EVIDENCE,data);
  }
  for (const [f,message] of [[wrong,'不是有效的 PDF'],[locked,'有密碼'],[overPages,'超過 100 頁']]){
   await file.setInputFiles(f);
   await p.getByRole('alert').filter({hasText:message}).waitFor();
   assert.equal(await p.locator('img[alt$="頁預覽"]').count(),0);
   assert.equal(await p.getByRole('link',{name:/下載 (PNG|JPG)/}).count(),0);
  }
  const mode=p.getByLabel('匯出範圍',{exact:true});
  const links=p.getByRole('list',{name:'已轉出的圖片'}).getByRole('link');
  await file.setInputFiles(payload);
  await mode.selectOption('range');
  const range=p.getByLabel('頁碼範圍',{exact:true});
  await range.fill('1,1');
  await btn('轉成圖片').click();
  await p.getByRole('alert').filter({hasText:'重複'}).waitFor();
  await range.fill('３，1');
  await btn('轉成圖片').click();
  await p.getByText('2 張圖片可下載。',{exact:true}).waitFor();
  assert.deepEqual(await links.evaluateAll(nodes=>nodes.map(n=>n.download)),['page-003.png','page-001.png']);
  const [png]=await Promise.all([p.waitForEvent('download'),p.getByRole('link',{name:'下載第 3 頁',exact:true}).click()]);
  assert.deepEqual([...(await readFile(await png.path())).subarray(0,8)],[137,80,78,71,13,10,26,10]);
  assert.equal(await p.locator('a[download$=".zip"]').count(),0);
  await p.evaluate(()=>{window.kdlSheetClose=true;});
  await btn('一次儲存這批').click();
  await p.getByText('已關閉系統選單，圖片仍在下方。',{exact:true}).waitFor();
  assert.equal(await links.count(),2);
  await p.evaluate(()=>{window.kdlSheetClose=false;});
  await btn('一次儲存這批').click();
  await p.waitForFunction(()=>Array.isArray(window.kdlSharePayload));
  assert.deepEqual(await p.evaluate(()=>window.kdlSharePayload),[
    ['page-003.png','image/png',137,80,78],['page-001.png','image/png',137,80,78],
  ]);
  await p.evaluate(()=>{window.kdlSheetAvailable=false;});
  await mode.selectOption('all');
  assert.equal(await links.count(),0);
  await format.selectOption('jpg');
  await btn('轉成圖片').click();
  await p.getByText('3 張圖片可下載。',{exact:true}).waitFor();
  assert.deepEqual(await links.evaluateAll(nodes=>nodes.map(n=>n.download)),['page-001.jpg','page-002.jpg','page-003.jpg']);
  assert.equal(await btn('一次儲存這批').count(),0);
  await p.getByText('這個瀏覽器無法一次儲存這批圖片，可逐張下載。',{exact:true}).waitFor();
  const [jpg]=await Promise.all([p.waitForEvent('download'),p.getByRole('link',{name:'下載第 2 頁',exact:true}).click()]);
  assert.deepEqual([...(await readFile(await jpg.path())).subarray(0,3)],[255,216,255]);
  await file.setInputFiles(wrong);
  await p.getByRole('alert').filter({hasText:'不是有效的 PDF'}).waitFor();
  assert.equal(await links.count(),0);
  await p.evaluate(()=>{
   const original=HTMLCanvasElement.prototype.toBlob;
   HTMLCanvasElement.prototype.toBlob=function(callback,...rest){original.call(this,blob=>{window.kdlPdfRasterPending=()=>callback(blob);},...rest);};
  });
  await file.setInputFiles(payload);
  await mode.selectOption('single');
  await p.waitForFunction(()=>typeof window.kdlPdfRasterPending==='function');
  await btn('取消預覽').click();
  await p.evaluate(()=>window.kdlPdfRasterPending());
  await btn('重試預覽').waitFor();
  assert.equal(await p.getByRole('link',{name:/下載 (PNG|JPG)/}).count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log(`PASS PDF→image ${mobileWebkit?'WebKit':'Chromium'} ${width}px: actual PNG/JPG colors, asymmetric orientation, rotated page, CJK grouped layout, 4MP cap, password/malformed/101-page refusal, cancel, no uploads, separate files, selected/all, system share mock and fallback`);
  await p.close();
 }
}finally{await browser.close();}
