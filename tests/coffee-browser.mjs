import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
import {COFFEE_KEY,COOLDOWN} from '../src/modules/coffee/coffee.mjs';
const wk=process.env.KDL_WEBKIT==='1',origin='https://kdl-coffee.test',day=86400000,first=new Date(2026,11,8,12).valueOf();
const csp=(await readFile('dist/_headers','utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
const browser=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try{
 for (const width of wk?[390]:[320,390,1440]){
  const context=await browser.newContext({...(wk?devices['iPhone 13']:{}),viewport:{width,height:820},acceptDownloads:true});
  const external=[],errors=[];
  await context.route(u=>['https:','http:'].includes(u.protocol),route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin==='https://fonts.googleapis.com'&&u.pathname==='/css2')return route.fulfill({status:200,contentType:'text/css',body:''});
   if(u.origin!==origin||req.method()!=='GET'){external.push(u.origin);return route.abort();}
   const file=u.pathname==='/'?'/index.html':u.pathname;
   if(!/^\/(?:index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(file))return route.fulfill({status:404});
   return route.fulfill({path:resolve('dist','.'+file),headers:file==='/index.html'?{'content-security-policy':csp}:{}});
  });
  const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));
  const button=n=>p.getByRole('button',{name:n,exact:true});
  const frame=p.getByRole('complementary',{name:'支持 KDL',exact:true});
  const link=p.getByRole('link',{name:'下載 JPG',exact:true});
  const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),COFFEE_KEY);
  const waitState=(truth,value)=>p.waitForFunction(([key,prop,x])=>JSON.parse(localStorage.getItem(key))?.[prop]===x,[COFFEE_KEY,truth,value]);
  await p.clock.setFixedTime(first);
  await p.goto(origin+'/#tool/image-compress');
  const raw=await p.evaluate(()=>{
   const c=document.createElement('canvas');c.width=40;c.height=20;
   const ctx=c.getContext('2d');ctx.fillStyle='#105a45';ctx.fillRect(0,0,40,20);
   return c.toDataURL().split(',')[1];
  });
  const generate=async()=>{
   await p.getByLabel('選擇圖片',{exact:true}).setInputFiles({name:'paint.png',mimeType:'image/png',buffer:Buffer.from(raw,'base64')});
   await button('產生 JPG').click();
   await link.waitFor();
  };
  const dl=async()=>{
   const [file]=await Promise.all([p.waitForEvent('download'),link.click()]);
   assert.equal(file.suggestedFilename(),'kdl-image.jpg');
   assert.equal(await file.failure(),null);
  };
  await generate();
  assert.equal(await state(),null);
  await dl();await waitState('count',1);
  await dl();
  assert.equal((await state()).count,1);
  await generate();await dl();await waitState('count',2);
  assert.equal(await frame.count(),0);
  await p.clock.setFixedTime(first+day);
  await button('番茄鐘').click();
  await button('番茄鐘快捷欄').click();
  await button('我的工作台').click();
  await button('快捷番茄鐘').click();
  await button('開始快捷番茄鐘').click();
  await p.evaluate(()=>{location.hash='#tool/image-compress';});
  await generate();await dl();await waitState('count',3);
  assert.equal(await frame.count(),0,'an active focus timer suppresses the offer');
  assert.equal((await state()).lastShown,0);
  await p.reload();
  await generate();await dl();await frame.waitFor();
  assert.equal((await state()).lastShown,first+day);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(width===390&&process.env.KDL_COFFEE_SHOT)await frame.screenshot({path:process.env.KDL_COFFEE_SHOT});
  await button('稍後').click();
  assert.equal(await frame.count(),0);
  assert.ok(await link.evaluate(e=>e===document.activeElement));
  await generate();await dl();await waitState('count',1);
  assert.equal(await frame.count(),0);
  await p.clock.setFixedTime(first+2*day);
  await generate();await dl();await waitState('count',2);
  await p.clock.setFixedTime(first+day+COOLDOWN);
  await generate();await dl();await frame.waitFor();
  await button('不再顯示').click();await waitState('optOut',true);
  assert.equal(await frame.count(),0);
  await p.clock.setFixedTime(first+2*day+2*COOLDOWN);
  await p.reload();await generate();await dl();
  assert.equal(await frame.count(),0);
  assert.equal((await state()).optOut,true);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS '+(wk?'WebKit':'Chromium')+' '+width+' first-day suppression, repeat download dedupe, running-timer suppression, cross-day/reload, cooldown, opt-out, no overflow/network');
  await context.close();
 }
}finally{await browser.close();}
