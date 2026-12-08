import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { chromium,webkit,devices } from 'playwright';
import { PDFDocument,degrees } from 'pdf-lib';
import { encryptedBase64 } from './fixtures/pdf-raster-encrypted.mjs';

const wk=process.env.KDL_WEBKIT==='1',staticDir=process.env.KDL_STATIC_DIR||'dist';
const browser=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const payload=(name,buffer)=>({name,mimeType:'application/pdf',buffer:Buffer.from(buffer)});
try{
 for(const width of wk?[390]:[320,390,1440]){
  const p=await browser.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:800},colorScheme:width===390?'dark':'light',acceptDownloads:true});
  const errors=[],outbound=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.postData()||r.method()!=='GET'||r.url().includes('kdl-private-scan-canary'))outbound.push(r.url());});
  if(wk){
   const header=(await readFile(staticDir+'/_headers','utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
   await p.route('https://kdl.test/**',route=>{
    const path=new URL(route.request().url()).pathname;
    const suffix=path==='/'?'/index.html':path;
    if(!/^\/(?:index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(suffix))return route.fulfill({status:404});
    return route.fulfill({path:staticDir+suffix,headers:path==='/'?{'content-security-policy':header}:{}});
   });
  }
  await p.goto(wk?'https://kdl.test/':process.env.BASE_URL||'http://127.0.0.1:5173');
  const btn=n=>p.getByRole('button',{name:n,exact:true});
  const link=p.getByRole('link',{name:'下載壓縮版',exact:true});
  const notice=p.getByRole('status').filter({hasText:/壓縮/});
  const file=p.getByLabel('選擇 PDF',{exact:true});
  await btn('模組中心').click();
  await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('PDF壓縮');
  await p.locator('[data-module-icon="pdf-compress"]').waitFor();
  await btn('開啟PDF 壓縮').click();
  await p.getByRole('heading',{name:'PDF 壓縮',exact:true}).waitFor();
  const illustrations=await p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=800;c.height=980;
    const ctx=c.getContext('2d'),data=ctx.createImageData(800,980);
    let seed=151;
    for(let i=0;i<data.data.length;i+=4){
      for(let j=0;j<3;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data.data[i+j]=228+(seed>>>27);}
      data.data[i+3]=255;
    }
    ctx.putImageData(data,0,0);ctx.fillStyle='#b00022';ctx.fillRect(35,45,170,100);
    ctx.fillStyle='#121212';ctx.font='30px sans-serif';ctx.fillText('SCAN PAGE 1',32,206);
    const a=c.toDataURL('image/png').split(',')[1];
    ctx.fillStyle='#174495';ctx.fillRect(35,45,170,100);ctx.fillStyle='black';ctx.fillText('PAGE 2',32,275);
    const b=c.toDataURL('image/png').split(',')[1];
    c.width=c.height=1;return [a,b,c.toDataURL('image/jpeg',.1).split(',')[1]];
  });
  const scanDoc=await PDFDocument.create();
  for(const [i,png] of illustrations.slice(0,2).entries()){
   const image=await scanDoc.embedPng(Buffer.from(png,'base64'));
   const page=scanDoc.addPage([400,490]);
   if(i===1)page.setRotation(degrees(90));
   page.drawImage(image,{x:0,y:0,width:400,height:490});
  }
  const scan=payload('kdl-private-scan-canary.pdf',await scanDoc.save());
  const textDoc=await PDFDocument.create();
  const [textPage]=await textDoc.copyPages(scanDoc,[0]);
  textDoc.addPage(textPage);
  textPage.drawText('Searchable OCR is retained in source',{x:16,y:40,size:11});
  const labelled=payload('selectable.pdf',await textDoc.save());
  const compact=await PDFDocument.create();
  const compactImage=await compact.embedJpg(Uint8Array.from(Buffer.from(illustrations[2],'base64')));
  compact.addPage([500,500]).drawImage(compactImage,{x:0,y:0,width:500,height:500});
  const alreadySmall=payload('already-small.pdf',await compact.save());
  const form=await PDFDocument.create();
  const page=form.addPage([120,150]);
  form.getForm().createTextField('field').addToPage(page,{x:6,y:10,width:90,height:16});
  const interactive=payload('form.pdf',await form.save());
  const over=await PDFDocument.create();for(let i=0;i<41;i++)over.addPage([50,50]);
  const overPages=payload('over.pdf',await over.save());
  async function download(quality){
    await p.getByRole('radio',{name:quality,exact:true}).check();
    await btn('壓縮').click();
    await link.waitFor();
    const [d]=await Promise.all([p.waitForEvent('download'),link.click()]);
    assert.equal(d.suggestedFilename(),'compressed.pdf');
    const bytes=await readFile(await d.path()),doc=await PDFDocument.load(bytes);
    assert.ok(bytes.length<scan.buffer.length*.4);
    assert.deepEqual(doc.getPages().map(x=>[x.getWidth(),x.getHeight()]),[[400,490],[490,400]]);
    await notice.filter({hasText:'壓縮完成。'}).waitFor();
    return bytes;
  }
  await file.setInputFiles(scan);
  const standard=await download('標準');
  const smaller=await download('更小');
  assert.ok(smaller.length<standard.length);
  if(process.env.KDL_COMPRESS_EVIDENCE){
   await writeFile(process.env.KDL_COMPRESS_EVIDENCE+'-source.pdf',scan.buffer);
   await writeFile(process.env.KDL_COMPRESS_EVIDENCE+'-normal.pdf',standard);
   await writeFile(process.env.KDL_COMPRESS_EVIDENCE+'-small.pdf',smaller);
   await p.screenshot({path:process.env.KDL_COMPRESS_EVIDENCE+'.png',fullPage:true});
  }
  for(const [invalid,message] of [[labelled,'有可選取文字'],[interactive,'表單或簽章'],[overPages,'超過 40 頁'],[payload('bad.pdf','bad'),'不是有效的 PDF'],[payload('locked.pdf',Buffer.from(encryptedBase64,'base64')),'有密碼']]){
   await file.setInputFiles(invalid);
   assert.equal(await link.count(),0);
   await btn('壓縮').click();
   await p.getByRole('alert').filter({hasText:message}).waitFor();
   assert.equal(await link.count(),0);
  }
  await file.setInputFiles(alreadySmall);
  await btn('壓縮').click();
  await notice.filter({hasText:'壓縮後沒有變小'}).waitFor();
  assert.equal(await link.count(),0);
  await file.setInputFiles(scan);
  await p.evaluate(()=>{
    const original=HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob=function(callback,...args){
      original.call(this,blob=>{window.kdlPendingCompression=()=>callback(blob);},...args);
    };
  });
  await btn('壓縮').click();
  await p.waitForFunction(()=>typeof window.kdlPendingCompression==='function');
  await btn('取消').click();
  await p.evaluate(()=>window.kdlPendingCompression());
  assert.equal(await link.count(),0);
  assert.ok(await btn('壓縮').isEnabled());
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log(`PASS PDF compress ${wk?'WebKit':'Chromium'} ${width}px: ${scan.buffer.length} → ${standard.length} → ${smaller.length} bytes; 2 oriented pages, rejects incompatible, no stale download, no upload`);
  await p.close();
 }
}finally{await browser.close();}
