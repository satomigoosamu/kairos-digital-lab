import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.argv.includes('--webkit'),origin='https://kdl-zodiac.test',dir='dist';
const csp=(await readFile(resolve(dir,'_headers'),'utf8')).match(/Content-Security-Policy:[ \t]*(.+)/i)[1].trim();
assert(csp.includes("script-src 'self'"));
const b=await(wk?webkit:chromium).launch({headless:true,...(wk?{executablePath:process.env.WEBKIT}:process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try{
 for(const width of wk?[390,844]:[320,390,1440]){
  const p=await b.newPage({...(width<900?devices['iPhone 13']:{}),viewport:{width,height:width===844?390:810},hasTouch:width<900,reducedMotion:'reduce'});
  try{
   const errors=[],outside=[],requests=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(/Content Security Policy|Refused to|violates the following/i.test(m.text()))errors.push(m.text());});
   await p.route(/^https?:/,async route=>{
    const req=route.request(),u=new URL(req.url());
    requests.push([u.origin,u.pathname,u.search,req.method()]);
    if(u.origin==='https://fonts.googleapis.com'&&u.pathname==='/css2')return route.fulfill({status:200,contentType:'text/css',body:''});
    if(u.origin!==origin||req.method()!=='GET'||req.postData()){outside.push(req.url());return route.abort();}
    const f=({'/':'/index.html','/start/':'/start/index.html','/zodiac/':'/zodiac/index.html'})[u.pathname]??u.pathname;
    if(!/^\/(?:index\.html|start\/index\.html|assets\/[\w.-]+|brand\/[\w.-]+|zodiac\/[\w.-]+)$/.test(f))return route.fulfill({status:404});
    return route.fulfill({path:resolve(dir,'.'+f),headers:f.endsWith('.html')?{'content-security-policy':csp}:f.endsWith('.mjs')?{'content-type':'application/javascript'}:{}});
   });
   const go=l=>width<900?l.tap():l.click(),btn=n=>p.getByRole('button',{name:n,exact:true});
   await p.goto(origin+'/start/');
   await go(p.locator('#categories a[href="#category/fortune"]'));
   assert.equal(await p.getByRole('link',{name:/^免費塔羅/}).getAttribute('href'),'/tarot-ink/');
   const entry=p.getByRole('link',{name:/^星座運勢/});
   assert.equal(await entry.count(),1);
   assert.equal(await entry.getAttribute('href'),'/zodiac/');
   await go(entry);await p.waitForURL(origin+'/zodiac/');
   const sign=p.getByRole('group',{name:'選星座'}).getByRole('button');
   await sign.first().waitFor();
   const requestCount=requests.length;
   assert.equal(await sign.count(),12);
   const shapes=await p.locator('#signs svg path').evaluateAll(paths=>paths.map(path=>path.getAttribute('d')));
   assert.equal(new Set(shapes).size,12);assert(shapes.every(Boolean));
   assert.equal(await btn('今日').count(),0);
   assert.equal(await p.locator('input').count(),0);
   const read=()=>p.locator('#reading-text').textContent();
   await btn('牡羊座').press('Enter');
   assert.equal(await btn('牡羊座').getAttribute('aria-pressed'),'true');
   assert.match(await read(),/十分鐘/);
   await go(btn('感情'));assert.match(await read(),/約個時間/);
   await go(btn('本週'));assert.match(await read(),/陪伴、幫忙/);
   await go(btn('雙魚座'));
   assert.equal(await btn('牡羊座').getAttribute('aria-pressed'),'false');
   assert.equal(await btn('雙魚座').getAttribute('aria-pressed'),'true');
   assert.equal(await btn('本週').getAttribute('aria-pressed'),'true');
   assert.equal(await btn('感情').getAttribute('aria-pressed'),'true');
   assert.match(await read(),/想想再回覆/);
   await go(btn('工作'));assert.match(await read(),/兩個問題/);
   for(const item of await sign.all()){await go(item);assert.ok((await read()).length>15);}
   assert.equal(requests.length,requestCount,'選擇不發網路請求');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&localStorage.length===0&&sessionStorage.length===0));
   await p.reload();assert.equal(await btn('今日').count(),0);
   await go(p.getByRole('link',{name:'返回命理與占卜',exact:true}));
   await p.waitForURL(origin+'/#category/fortune');
   const open=btn('開啟星座運勢');await open.waitFor();assert.equal(await open.count(),1);
   assert.equal(await p.locator('[data-module-icon="zodiac"]').count(),1);
   await go(open);await p.waitForURL(origin+'/zodiac/');
   await p.goto(origin+'/#tool/zodiac');await p.waitForURL(origin+'/zodiac/');
   assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
   console.log('PASS Zodiac',wk?'WebKit':'Chromium',width,'12 signs / 6 filters / 2 entry points / no overflow or data persistence');
  }finally{await p.close();}
 }
}finally{await b.close();}
