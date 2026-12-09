import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';

const wk=process.env.KDL_WEBKIT==='1', variant=wk?'WebKit':'Chromium';
const baseline=process.env.KDL_LEGACY_DIR;
const out=resolve('dist'), origin='https://kdl-landing-rc.test';
const csp=(await readFile(resolve(out,'_headers'),'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
const browser=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const heading=(p,name)=>p.getByRole('heading',{name,exact:true});
try{
 for(const width of wk?[390]:[320,390,1440]){
  const context=await browser.newContext({...(wk?devices['iPhone 13']:{}),viewport:{width,height:800},hasTouch:width<640,reducedMotion:'reduce'});
  const errors=[],outside=[];
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  let serving=baseline?resolve(baseline):out;
  await context.route(/^https?:/,async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin==='https://fonts.googleapis.com'&&u.pathname==='/css2'&&req.method()==='GET')return route.fulfill({status:200,contentType:'text/css',body:''});
   if(u.origin!==origin||req.method()!=='GET'||req.postData()){outside.push(u.origin);return route.abort();}
   const field=({'/':'/index.html','/start/':'/start/index.html'})[u.pathname]??u.pathname;
   if(!/^\/(?:index\.html|start\/index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(field))return route.fulfill({status:404});
   return route.fulfill({path:resolve(serving,'.'+field),headers:field.endsWith('.html')?{'content-security-policy':csp}:{}});
  });
  const p=await context.newPage();
  p.setDefaultTimeout(8000);
  await p.goto(origin+'/');
  await heading(p,'還沒有題庫').waitFor();
  const note='合成記事｜保留原資料';
  await button(p,'模組中心').click();
  await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('備忘錄');
  await button(p,'開啟記事本與日曆').click();
  await heading(p,'我的記事').waitFor();
  await p.getByLabel('記事標題',{exact:true}).fill(note);
  await p.getByLabel('內容',{exact:true}).fill('這是隔離驗收用資料');
  await button(p,'儲存記事').click();
  await heading(p,note).waitFor();
  const stored=await p.evaluate(()=>localStorage.getItem('kdl.organizer.v1'));
  assert.ok(stored.includes(note));
  if(baseline){
   assert.equal(await p.getByRole('link',{name:'工具索引（另開分頁）',exact:true}).count(),0);
   serving=out;
   await p.reload();
  }
  await button(p,'番茄鐘').click();
  await button(p,'番茄鐘快捷欄').click();
  await button(p,'我的工作台').click();
  await button(p,'快捷番茄鐘').click();
  await button(p,'開始快捷番茄鐘').click();
  await button(p,'暫停快捷番茄鐘').waitFor();
  await button(p,'關閉快捷面板').click();

  const indexLink=p.getByRole('link',{name:'工具索引（另開分頁）',exact:true});
  assert.equal(await indexLink.getAttribute('href'),'/start/');
  assert.equal(await indexLink.getAttribute('target'),'_blank');
  assert.match(await indexLink.getAttribute('rel'),/noopener/);
  const [index]=await Promise.all([context.waitForEvent('page'), indexLink.click()]);
  await heading(index,'今天要處理什麼？').waitFor();
  await index.waitForFunction(()=>document.querySelector('.brand img').naturalWidth>0);
  assert.equal(await index.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(234, 228, 219)');
  assert.equal(await index.locator('.search-box').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(241, 235, 226)');
  assert.equal(await index.evaluate(()=>document.documentElement.scrollWidth),width);
  await index.getByRole('searchbox',{name:'搜尋工具'}).fill('備忘錄');
  await index.getByRole('link',{name:/^記事本與日曆/}).click();
  await heading(index,note).waitFor();
  assert.equal(await index.evaluate(()=>localStorage.getItem('kdl.organizer.v1')),stored);
  await index.close();
  await button(p,'快捷番茄鐘').click();
  await button(p,'暫停快捷番茄鐘').waitFor();
  assert.equal(await p.evaluate(()=>localStorage.getItem('kdl.organizer.v1')),stored);
  assert.deepEqual(errors,[]);
  assert.deepEqual(outside,[]);
  console.log(`PASS ${variant} ${width}: ${baseline?'v1.7.68 note survives upgrade; ':''}warm index and logo, cross-tab notes, running timer and original data preserved`);
  await context.close();
 }
}finally{await browser.close();}
