import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.env.KDL_WEBKIT==='1',dir=process.env.KDL_STATIC_DIR||'dist',origin='https://kdl-tarot.test';
const csp=(await readFile(resolve(dir,'_headers'),'utf8')).match(/Content-Security-Policy:[ \t]*(.+)/i)[1].trim();
const b=await(wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try {
 for(const width of wk?[390,844]:[320,390,1440]){
  const p=await b.newPage({...(width<900?devices['iPhone 13']:{}),viewport:{width,height:width===844?390:800},hasTouch:width<900,reducedMotion:'reduce'});
  const errors=[],outside=[],plates=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/(Content Security Policy|Refused to|violates the following)/i.test(m.text()))errors.push(m.text());});
  await p.route(/^https?:/,async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin==='https://fonts.googleapis.com'&&u.pathname==='/css2')return route.fulfill({status:200,contentType:'text/css',body:''});
   if(u.origin!==origin||req.method()!=='GET'||req.postData()){outside.push(u.origin);return route.abort();}
   if(u.pathname.startsWith('/tarot-ink/plates/'))plates.push(u.pathname);
   const f=({'/':'/index.html','/start/':'/start/index.html','/tarot-ink/':'/tarot-ink/index.html'})[u.pathname]??u.pathname;
   if(!/^\/(?:index\.html|start\/index\.html|assets\/[\w.-]+|brand\/[\w.-]+|tarot-ink\/(?:[\w.-]+|plates\/[\w.-]+))$/.test(f))return route.fulfill({status:404});
   return route.fulfill({path:resolve(dir,'.'+f),headers:f.endsWith('.html')?{'content-security-policy':csp}:{}});
  });
  await p.addInitScript(()=>{let i=0;const draws=[0,.85,.4,.2,.31,.7,.5,.3,.87,.8];Math.random=()=>draws[i++%draws.length];});
  const go=l=>width<900?l.tap():l.click(),btn=n=>p.getByRole('button',{name:n,exact:true});
  // Landing goes straight to the single entry without visiting the old module.
  await p.goto(origin+'/start/');await go(p.locator('#categories a[href="#category/fortune"]'));
  await p.getByRole('heading',{name:'命理與占卜',exact:true}).waitFor();
  const link=p.getByRole('link',{name:/^免費塔羅/});assert.equal(await link.count(),1);
  assert.equal(await link.getAttribute('href'),'/tarot-ink/');await go(link);await p.waitForURL(origin+'/tarot-ink/');
  assert.equal(await p.getByRole('combobox',{name:'選牌'}).count(),0);
  assert(await p.getByRole('heading',{name:'免費塔羅',exact:true}).isVisible());
  const sig=()=>p.evaluate(()=>({id:singleDraw.id,pose:singleDraw.pose,revealed:singleDraw.revealed}));
  const first=await sig();assert.deepEqual(first,{id:'lovers',pose:'reversed',revealed:false});
  assert(await p.locator('#reading').isHidden());
  await p.locator('#card').press('Enter');await p.waitForFunction(()=>singleDraw.revealed&&!busy);
  assert.deepEqual(await sig(),{...first,revealed:true});
  await go(btn('未來・1–3 個月'));assert.deepEqual(await sig(),{...first,revealed:true});
  await go(btn('三張牌陣'));assert(await p.evaluate(()=>new Set(spread.map(x=>x.id)).size===3));
  for(const j of [2,0,1]){await go(p.locator('.spread-slot').nth(j));await p.waitForFunction(i=>spread[i].revealed&&!busy,j);}
  await go(btn('單張牌'));assert.deepEqual(await sig(),{...first,revealed:true});
  assert(await p.locator('#reading').isVisible());assert(new Set(plates).size<9);
  await go(p.locator('#drawRandom'));assert((await sig()).revealed===false);assert(await p.locator('#reading').isHidden());
  assert(await p.evaluate(()=>innerWidth===document.documentElement.scrollWidth&&Object.keys(localStorage).every(k=>!k.toLowerCase().includes('tarot'))));
  await go(p.getByRole('link',{name:'返回命理與占卜',exact:true}));await p.waitForURL(origin+'/#category/fortune');
  await p.getByRole('heading',{name:'命理與占卜',exact:true}).waitFor();
  const open=btn('開啟免費塔羅');assert.equal(await open.count(),1);await go(open);await p.waitForURL(origin+'/tarot-ink/');
  await p.goto(origin+'/#tool/tarot');await p.waitForURL(origin+'/tarot-ink/');
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log('PASS direct and legacy tarot',wk?'WebKit':'Chromium',width,'one entry, private draw and orientation, three-card, return, no storage or network');
  await p.close();
 }
}finally{await b.close();}
