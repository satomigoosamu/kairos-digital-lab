import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
import {syntheticPdf} from './synthetic-pdf.mjs';

const wk=process.env.KDL_WEBKIT==='1', staticDir=process.env.KDL_STATIC_DIR||'dist';
const browser=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const origin=process.env.BASE_URL||'https://kdl.test';
const header=(await readFile(resolve(staticDir,'_headers'),'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
try{
 for(const width of wk?[390]:[320,390,1440]){
  const page=await browser.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:825},colorScheme:width===390?'dark':'light'});
  const errors=[],outbound=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const r=route.request(),url=new URL(r.url());
   if(url.origin==='https://fonts.googleapis.com' && url.pathname==='/css2' && r.method()==='GET')return route.fulfill({status:200,contentType:'text/css',body:''});
   if(url.origin!==origin||r.method()!=='GET'||r.postData()||url.href.includes('fixture-import-private')) {outbound.push(url.origin+' '+r.method());return route.abort();}
   const name=url.pathname==='/'?'/index.html':url.pathname;
   if(!/^\/(?:index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(name))return route.fulfill({status:404});
   return route.fulfill({path:resolve(staticDir,'.'+name),headers:name==='/index.html'?{'content-security-policy':header}:{}});
  });
  await page.goto(origin);
  const button=name=>page.getByRole('button',{name,exact:true});
  await button('匯入題庫').click();
  const dialog=page.getByRole('dialog',{name:'匯入題庫',exact:true});
  const status=dialog.getByRole('status',{name:'匯入進度',exact:true});
  await status.waitFor({state:'attached',timeout:4000});
  const input=dialog.locator('input[type=file]');
  const fixture={name:'fixture-import-private.pdf',mimeType:'application/pdf',buffer:Buffer.from(syntheticPdf())};
  await page.evaluate(()=>{
   window.recorded=[];
   const live=document.querySelector('[aria-label="匯入進度"]');
   new MutationObserver(()=>window.recorded.push(live.textContent)).observe(live,{subtree:true,childList:true,characterData:true});
   const old=File.prototype.arrayBuffer;
   File.prototype.arrayBuffer=function(){
    const file=this;
    return new Promise(resolve=>{window.releaseRead=()=>{File.prototype.arrayBuffer=old;resolve(old.call(file));};});
   };
  });
  await input.setInputFiles(fixture);
  await page.waitForFunction(()=>typeof window.releaseRead==='function');
  await status.filter({hasText:'正在讀取題庫…'}).waitFor();
  assert.equal(await status.evaluate(el=>el.closest('[aria-busy="true"]')===null),true,'live status is outside the busy subtree');
  assert.ok(await button('建立工作區').isDisabled());
  assert.ok(await button('關閉匯入').isDisabled());
  await page.evaluate(()=>window.releaseRead());
  await status.filter({hasText:'可建立工作區'}).waitFor();
  assert.ok(await page.evaluate(()=>window.recorded.some(s=>s.includes('正在整理題目'))),'PDF parse stage emitted');
  await page.evaluate(()=>{
   const old=File.prototype.text;
   File.prototype.text=function(){File.prototype.text=old;return Promise.reject(new Error('synthetic read failure'));};
  });
  await input.setInputFiles({name:'read-failure.txt',mimeType:'text/plain',buffer:Buffer.from('Synthetic')});
  await dialog.getByRole('alert').filter({hasText:'讀檔失敗'}).waitFor();
  assert.ok(await button('建立工作區').isDisabled());
  assert.equal(await status.textContent(),'');
  await input.setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('[{"question":"no answers"}]')});
  await dialog.getByRole('alert').filter({hasText:'檔案解析失敗'}).waitFor();
  assert.ok(await button('建立工作區').isDisabled());
  assert.equal(await status.textContent(),'');
  await input.setInputFiles(fixture);
  await status.filter({hasText:'可建立工作區'}).waitFor();
  await dialog.getByText('預覽前',{exact:false}).last().waitFor();
  const title=dialog.locator('input[type=text]').first();
  await title.fill('Retry test bank');
  await page.evaluate(()=>{
   window.originalPut=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(value){const req=window.originalPut.call(this,value);this.transaction.abort();return req;};
  });
  await button('建立工作區').click();
  await dialog.getByRole('alert').filter({hasText:'題目和設定都還在'}).waitFor();
  assert.equal(await title.inputValue(),'Retry test bank');
  assert.ok(await button('建立工作區').isEnabled());
  await page.evaluate(()=>{
   IDBObjectStore.prototype.put=window.originalPut;
   const desc=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete');
   Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...desc,set(fn){desc.set.call(this,function(event){
    if (this.mode==='readwrite') window.finishSave=()=>{Object.defineProperty(IDBTransaction.prototype,'oncomplete',desc);fn.call(this,event);};
    else fn.call(this,event);
   });}});
  });
  await button('建立工作區').click();
  await page.waitForFunction(()=>typeof window.finishSave==='function');
  await status.filter({hasText:'正在建立工作區…'}).waitFor();
  assert.equal(await dialog.getByRole('alert').filter({hasText:'儲存失敗'}).count(),0);
  assert.ok(await button('正在建立…').isDisabled());
  await page.evaluate(()=>window.finishSave());
  await dialog.waitFor({state:'hidden'});
  await page.getByRole('button',{name:/Retry test bank/}).waitFor();
  await page.reload();
  await page.getByRole('button',{name:/Retry test bank/}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log(`PASS KDL import progress ${wk?'WebKit':'Chromium'} ${width}px: PDF read/parse, ready, invalid clears, aborted save keeps edits, retry persists, no upload`);
  await page.close();
 }
}finally{await browser.close();}
