import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { chromium,webkit,devices } from 'playwright';
import { PDFDocument,degrees,rgb } from 'pdf-lib';
import { encryptedBase64 } from './fixtures/pdf-raster-encrypted.mjs';

const wk=process.env.KDL_WEBKIT==='1',staticDir=process.env.KDL_STATIC_DIR||'dist';
const browser=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const input=await PDFDocument.create();
for(const [i,width] of [200,240,280].entries()){
 const page=input.addPage([width,320]);
 page.drawText('SELECTABLE PAGE '+(i+1),{x:18,y:240,size:12});
 page.drawRectangle({x:18,y:275,width:50,height:20,color:rgb(.75,.06,.05)});
 if(i===1)page.setRotation(degrees(270));
 if(i===2)page.setRotation(degrees(90));
}
const scan={name:'kdl-private-rotation-canary.pdf',mimeType:'application/pdf',buffer:Buffer.from(await input.save())};
try{
 for(const width of wk?[390]:[320,390,1440]){
  const p=await browser.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:800},colorScheme:width===390?'dark':'light',acceptDownloads:true});
  const errors=[],outbound=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.postData()||r.method()!=='GET'||r.url().includes('kdl-private-rotation-canary'))outbound.push(r.url());});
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
  const radio=n=>p.getByRole('radio',{name:n,exact:true});
  const file=p.getByLabel('選擇 PDF',{exact:true}),range=p.getByRole('textbox',{name:'頁碼',exact:true});
  await btn('模組中心').click();
  await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('PDF旋轉');
  await btn('開啟PDF 頁面整理').click();
  await btn('旋轉頁面').click();
  assert.ok(await radio('指定頁面').isChecked());
  await file.setInputFiles(scan);
  assert.ok(await btn('旋轉').isDisabled());
  assert.equal(await p.getByLabel('預覽頁碼',{exact:true}).count(),0);
  await btn('預覽原檔').click();
  const previewPage=p.getByLabel('預覽頁碼',{exact:true});
  const firstPreview=p.getByRole('img',{name:'原檔第 1 頁預覽',exact:true});
  await firstPreview.waitFor();
  await previewPage.selectOption('3');
  const thirdPreview=p.getByRole('img',{name:'原檔第 3 頁預覽',exact:true});
  await thirdPreview.waitFor();
  const size=await thirdPreview.evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight];});
  assert.deepEqual(size,[640,560]);
  const add=n=>btn(`加入第 ${n} 頁`);
  await range.fill('３');
  await add(3).focus();
  await p.keyboard.press('Enter');
  await p.getByRole('status').filter({hasText:'第 3 頁已在清單中。'}).waitFor();
  assert.equal(await range.inputValue(),'３');
  assert.equal(await add(3).evaluate(el=>el===document.activeElement),true);
  await range.fill('3-');
  await add(3).click();
  await p.getByRole('status').filter({hasText:'先修正頁碼'}).waitFor();
  assert.equal(await range.inputValue(),'3-');
  await range.fill('');
  await add(3).click();
  await p.getByRole('status').filter({hasText:'已加入第 3 頁。'}).waitFor();
  assert.equal(await range.inputValue(),'3');
  await previewPage.selectOption('2');
  await p.getByRole('img',{name:'原檔第 2 頁預覽',exact:true}).waitFor();
  await add(2).click();
  assert.equal(await range.inputValue(),'3, 2');
  await radio('全部頁面').check();
  assert.equal(await add(2).count(),0);
  await radio('指定頁面').check();
  assert.equal(await range.inputValue(),'3, 2');
  if(process.env.KDL_PREVIEW_EVIDENCE)await p.screenshot({path:process.env.KDL_PREVIEW_EVIDENCE,fullPage:true});
  await btn('收起原檔預覽').click();
  assert.equal(await thirdPreview.count(),0);

  async function runDownload(angles){
   await btn('旋轉').click();
   const [d]=await Promise.all([p.waitForEvent('download'),btn('下載 PDF').click()]);
   assert.equal(d.suggestedFilename(),'rotated.pdf');
   const bytes=await readFile(await d.path()),result=await PDFDocument.load(bytes);
   assert.deepEqual(result.getPages().map(pg=>[pg.getWidth(),pg.getHeight()]),[[200,320],[240,320],[280,320]]);
   assert.deepEqual(result.getPages().map(pg=>pg.getRotation().angle),angles);
   return bytes;
  }
  await range.fill('３，２');
  const selected=await runDownload([0,0,180]);
  await p.getByRole('status').filter({hasText:'已旋轉 2 頁，共 3 頁。'}).waitFor();
  if(process.env.KDL_ROTATE_EVIDENCE){
   await writeFile(process.env.KDL_ROTATE_EVIDENCE+'-source.pdf',scan.buffer);
   await writeFile(process.env.KDL_ROTATE_EVIDENCE+'-selected.pdf',selected);
   await p.screenshot({path:process.env.KDL_ROTATE_EVIDENCE+'.png',fullPage:true});
  }
  await radio('向左 90°').check();
  assert.equal(await btn('下載 PDF').count(),0);
  await radio('全部頁面').check();
  assert.equal(await range.count(),0);
  await runDownload([270,180,0]);
  await radio('轉 180°').check();
  await runDownload([180,90,270]);
  await radio('指定頁面').check();
  for(const [invalid,message] of [['4','不可超過'],['1,1','重複']]){
   await range.fill(invalid);await btn('旋轉').click();
   await p.getByRole('alert').filter({hasText:message}).waitFor();
   assert.equal(await btn('下載 PDF').count(),0);
  }
  await range.fill('2');
  await btn('預覽原檔').click();
  await firstPreview.waitFor();
  await file.setInputFiles({name:'locked.pdf',mimeType:'application/pdf',buffer:Buffer.from(encryptedBase64,'base64')});
  assert.equal(await firstPreview.count(),0);
  await btn('預覽原檔').click();
  await p.getByRole('alert').filter({hasText:'有密碼'}).waitFor();
  assert.equal(await firstPreview.count(),0);
  await btn('收起原檔預覽').click();
  await btn('旋轉').click();
  await p.getByRole('alert').filter({hasText:'加密保護'}).waitFor();
  assert.equal(await btn('下載 PDF').count(),0);
  await btn('擷取頁面').click();
  assert.equal(await p.getByRole('alert').count(),0);
  await file.setInputFiles(scan);
  await btn('預覽原檔').click();
  await firstPreview.waitFor();
  await range.fill('2-3');
  await previewPage.selectOption('3');
  await p.getByRole('img',{name:'原檔第 3 頁預覽',exact:true}).waitFor();
  await add(3).click();
  assert.equal(await range.inputValue(),'2-3');
  await previewPage.selectOption('1');
  await firstPreview.waitFor();
  await add(1).click();
  assert.equal(await range.inputValue(),'2-3, 1');
  await btn('擷取').click();
  const [d]=await Promise.all([p.waitForEvent('download'),btn('下載 PDF').click()]);
  assert.equal(d.suggestedFilename(),'pages.pdf');
  const extracted=await PDFDocument.load(await readFile(await d.path()));
  assert.deepEqual(extracted.getPages().map(pg=>pg.getWidth()),[240,280,200]);
  await btn('合併 PDF').click();
  assert.equal(await firstPreview.count(),0);
  assert.equal(await btn('預覽原檔').count(),0);

  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]); assert.deepEqual(outbound,[]);
  console.log(`PASS PDF rotate ${wk?'WebKit':'Chromium'} ${width}px: full-width range, right/left/180°, preview selection, manual ranges, output order/dimensions, malformed range and encrypted refusal, no stale or upload`);
  await p.close();
 }
}finally{await browser.close();}
