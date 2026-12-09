import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
import {PDFDocument,degrees} from 'pdf-lib';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-page-number.test';
const csp=(await readFile(resolve(dir,'_headers'),'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
const b=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const file=async n=>{
 const pdf=await PDFDocument.create();
 for(let i=0;i<n;i++){const page=pdf.addPage([242+i*18,360]);page.setCropBox(16,24,205+i*18,312);page.setRotation(degrees(i*90));page.drawText('SYNTHETIC BODY '+(i+1),{x:40,y:200,size:15});}
 return {name:'synthetic-'+n+'.pdf',mimeType:'application/pdf',buffer:Buffer.from(await pdf.save())};
};
try{
 for(const width of wk?[390]:[320,390,1440]){
  const p=await b.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:800},colorScheme:width===390?'dark':'light',acceptDownloads:true});
  const outside=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin==='https://fonts.googleapis.com'&&u.pathname==='/css2'&&req.method()==='GET')return route.fulfill({status:200,contentType:'text/css',body:''});
   if(u.origin!==origin||req.method()!=='GET'||req.postData()){outside.push(u.origin);return route.abort();}
   const field=u.pathname==='/'?'/index.html':u.pathname;
   if(!/^\/(?:index\.html|release\.json|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(field))return route.fulfill({status:404});
   return route.fulfill({path:resolve(dir,'.'+field),headers:field==='/index.html'?{'content-security-policy':csp}:{}});
  });
  await p.goto(origin);
  const button=n=>p.getByRole('button',{name:n,exact:true});
  await button('模組中心').click();
  await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('PDF 加頁碼');
  await button('開啟PDF 頁面整理').click();
  await button('加頁碼').click();
  const choose=p.getByLabel('選擇 PDF',{exact:true}),start=p.getByRole('textbox',{name:'起始頁碼',exact:true});
  const generate=button('加上頁碼'), download=button('下載 PDF');
  assert.equal(await start.inputValue(),'1');
  assert.ok(await generate.isDisabled());
  await choose.setInputFiles(await file(4));
  await start.fill('００７');
  await generate.click();
  await p.getByRole('status').filter({hasText:'已加上 4 頁的頁碼。'}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.KDL_NUMBER_SHOT&&width===390)await p.screenshot({path:process.env.KDL_NUMBER_SHOT,fullPage:true});
  await p.evaluate(()=>{
   const prev=URL.createObjectURL;
   window.capturePdf=null;
   URL.createObjectURL=function(blob){if(blob.type==='application/pdf')window.capturePdf=blob.arrayBuffer();return prev.call(this,blob);};
  });
  const [event]=await Promise.all([p.waitForEvent('download'),download.click()]);
  assert.equal(event.suggestedFilename(),'numbered.pdf');
  const bytes=Uint8Array.from(await p.evaluate(async()=>Array.from(new Uint8Array(await window.capturePdf))));
  const output=await PDFDocument.load(bytes);
  assert.deepEqual(output.getPages().map(x=>x.getRotation().angle),[0,90,180,270]);
  assert.equal(output.getPage(0).getCropBox().x,16);
  if(width===1440&&process.env.KDL_NUMBER_PDF)await writeFile(process.env.KDL_NUMBER_PDF,bytes);
  await start.fill('9998');assert.equal(await download.count(),0);
  await generate.click();
  await p.getByRole('alert').filter({hasText:'9999'}).waitFor();
  assert.equal(await download.count(),0);
  await start.clear();assert.ok(await generate.isDisabled());await start.fill('1');
  await choose.setInputFiles(await file(1));assert.equal(await download.count(),0);
  await generate.click();
  await p.getByRole('status').filter({hasText:'已加上 1 頁的頁碼。'}).waitFor();
  await button('刪除頁面').click();assert.equal(await download.count(),0);
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  await p.close();
  console.log(`PASS ${wk?'WebKit':'Chromium'} ${width}: search, local start number, rotated crop preserved, invalid range and stale download cleared, no transfer`);
 }
}finally{await b.close();}
