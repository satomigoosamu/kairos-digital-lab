import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-tarot.test';
const csp=(await readFile(resolve(dir,'_headers'),'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
const browser=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try{
 for(const width of wk?[390]:[320,390,1440]){
  const p=await browser.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:800},hasTouch:width<640,reducedMotion:'reduce'});
  p.setDefaultTimeout(6500);
  const errors=[],outside=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin==='https://fonts.googleapis.com'&&u.pathname==='/css2'&&req.method()==='GET')return route.fulfill({status:200,contentType:'text/css',body:''});
   if(u.origin!==origin||req.method()!=='GET'||req.postData()){outside.push(u.origin);return route.abort();}
   const field=({'/':'/index.html','/start/':'/start/index.html'})[u.pathname]??u.pathname;
   if(!/^\/(?:index\.html|start\/index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(field))return route.fulfill({status:404});
   return route.fulfill({path:resolve(dir,'.'+field),headers:field.endsWith('.html')?{'content-security-policy':csp}:{}});
  });
  const heading=(name)=>p.getByRole('heading',{name,exact:true});
  const btn=(name)=>p.getByRole('button',{name,exact:true});
  const table=p.getByRole('group',{name:'牌桌',exact:true});
  const card=(n)=>btn(`翻開第 ${n} 張牌`);
  const result=heading('這次抽到');
  await p.goto(origin+'/start/');
  await p.locator('#categories a[href="#category/fortune"]').click();
  await heading('命理與占卜').waitFor();
  await p.getByRole('link',{name:/^免費塔羅/}).click();
  await p.waitForURL(origin+'/#tool/tarot');
  await heading('免費塔羅').waitFor();
  await card(1).waitFor();
  const readStorage=()=>p.evaluate(()=>JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)]));
  const before=await readStorage();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.ok((await table.getByRole('button').all()).length===5);
  for(const button of await table.getByRole('button').all()){
   const box=await button.boundingBox();
   assert.ok(box && box.width>=44 && box.height>=44,JSON.stringify(box));
  }
  await card(2).press('Enter');
  await result.waitFor();
  assert.equal(await result.evaluate(e=>e===document.activeElement),true);
  assert.equal(await p.getByRole('heading',{level:3}).count(),1);
  assert.equal(await table.locator('[data-revealed="true"]').count(),1);
  await btn('三張').click();
  await card(1).waitFor();
  assert.equal(await card(1).evaluate(e=>e===document.activeElement),true);
  if(width<640)await card(3).tap();else await card(3).click();
  assert.equal(await table.locator('[data-revealed="true"]').count(),1);
  await table.locator('[data-revealed="true"]').dispatchEvent('click');
  assert.equal(await table.locator('[data-revealed="true"]').count(),1);
  await card(1).press('Enter');
  await card(5).press('Space');
  await result.waitFor();
  const visible=await table.locator('[data-revealed="true"] .kdl-tarot-card-name').allTextContents();
  const distinct=await p.getByRole('heading',{level:3}).allTextContents();
  assert.equal(new Set(distinct).size,3);
  assert.deepEqual(distinct,[visible[1],visible[0],visible[2]]);
  for(const label of ['眼前的事','值得留意','可以先做']) await p.getByText(label,{exact:true}).waitFor();
  assert.equal(await table.locator('[data-revealed="true"] .kdl-tarot-frame').first().evaluate(e=>getComputedStyle(e).animationName),'none');
  assert.equal(await readStorage(),before,'no tarot results written to storage');
  await btn('重新洗牌').click();
  await card(1).waitFor();
  assert.equal(await result.count(),0);
  await p.reload();
  await card(1).waitFor();
  assert.equal(await btn('單張').getAttribute('aria-pressed'),'true');
  await btn('返回模組中心').click();
  await heading('命理與占卜').waitFor();
  assert.equal(await btn('開啟免費塔羅').evaluate(e=>e===document.activeElement),true);
  await p.goto(origin+'/#tool/tarot');
  await p.evaluate(()=>{const next=crypto.getRandomValues.bind(crypto);let fail=true;crypto.getRandomValues=(...args)=>{if(fail){fail=false;throw Error('fixture');}return next(...args);};});
  await btn('重新洗牌').click();
  await p.getByRole('alert').filter({hasText:'這次沒洗好牌'}).waitFor();
  await btn('再試一次').click();
  await card(1).waitFor();
  assert.deepEqual(errors,[]);
  assert.deepEqual(outside,[]);
  console.log(`PASS tarot ${wk?'WebKit':'Chromium'} ${width}: index and catalog, single/three, unique cards and pick order, retry, focus, reduced motion, 44px and no persistence or transfer`);
  await p.close();
 }
}finally{await browser.close();}
