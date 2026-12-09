import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
import {PDFDocument} from 'pdf-lib';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-sheet-delete.test';
const csp=(await readFile(resolve(dir,'_headers'),'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
const b=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const file=async n=>{
 const pdf=await PDFDocument.create();
 for(let i=0;i<n;i++){const page=pdf.addPage([210+i*30,360]);page.drawText('PDF keep page '+(i+1),{x:30,y:200,size:15});}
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
  await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('PDF刪頁');
  await button('開啟PDF 頁面整理').click();
  await button('刪除頁面').click();
  const choose=p.getByLabel('選擇 PDF',{exact:true}), range=p.getByRole('textbox',{name:'要刪除的頁碼',exact:true});
  const generate=button('產生新版 PDF'), download=button('下載 PDF');
  await choose.setInputFiles(await file(4));
  assert.ok(await generate.isDisabled());
  await button('預覽原檔').click();
  await p.getByLabel('預覽頁碼',{exact:true}).selectOption('4');
  await p.getByRole('img',{name:'原檔第 4 頁預覽',exact:true}).waitFor();
  await button('標記刪除第 4 頁').click();
  assert.equal(await range.inputValue(),'4');
  await button('標記刪除第 4 頁').click();
  assert.equal(await range.inputValue(),'4');
  await range.fill('４，２');
  await generate.click();
  await p.getByRole('status').filter({hasText:'已刪除 2 頁，剩 2 頁。'}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.KDL_DELETE_SHOT&&width===390)await p.screenshot({path:process.env.KDL_DELETE_SHOT,fullPage:true});
  const capture=await p.evaluate(()=>{
   const prev=URL.createObjectURL;
   window.__kdlCapturedPdfBytes=null;
   URL.createObjectURL=function(blob){if(blob.type==='application/pdf')window.__kdlCapturedPdfBytes=blob.arrayBuffer();return prev.call(this,blob);};
   return true;
  });assert.equal(capture,true);
  const [event]=await Promise.all([p.waitForEvent('download'),download.click()]);
  assert.equal(event.suggestedFilename(),'pages-removed.pdf');
  const data=await p.evaluate(async()=>Array.from(new Uint8Array(await window.__kdlCapturedPdfBytes)));
  const kept=await PDFDocument.load(Uint8Array.from(data));
  assert.deepEqual(kept.getPages().map(x=>x.getWidth()),[210,270]);
  await range.fill('1-4');assert.equal(await download.count(),0);
  await generate.click();
  await p.getByRole('alert').filter({hasText:'保留至少一頁'}).waitFor();
  assert.equal(await download.count(),0);
  await range.fill('2');await choose.setInputFiles(await file(2));
  assert.equal(await range.inputValue(),'');
  assert.ok(await generate.isDisabled());
  assert.equal(await p.getByLabel('預覽頁碼',{exact:true}).count(),0);
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  await p.close();
  console.log(`PASS ${wk?'WebKit':'Chromium'} ${width}: search, preview marking, rejects all, untouched PDF order, reset on replacement, no transfer`);
 }
}finally{await b.close();}
