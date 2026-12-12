import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.env.KDL_WEBKIT==='1',origin='https://kdl-tarot-candidate.test',dir='dist';
const csp=(await readFile(resolve(dir,'_headers'),'utf8')).match(/Content-Security-Policy:[ \t]*(.+)/i)[1].trim();
assert(csp.includes("script-src 'self'")&&!csp.includes("script-src 'self' 'unsafe-inline'"));
const b=await (wk?webkit:chromium).launch({headless:true,...(!wk?{executablePath:process.env.BROWSER_EXE}:{})});
try{for(const width of wk?[390,844]:[320,390,1440]){
 const p=await b.newPage({...(width<900?devices['iPhone 13']:{}),viewport:{width,height:width===844?390:860},hasTouch:width<900,reducedMotion:'reduce'});
 const errs=[],out=[],plates=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.text().match(/(Content Security Policy|Refused to|violates the following)/i))errs.push({url:p.url(),source:m.location().url,text:m.text()});});
 await p.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.warn('CSP-TRACE '+JSON.stringify({directive:e.effectiveDirective,uri:e.blockedURI,line:e.lineNumber,source:e.sourceFile,policy:e.originalPolicy}))));
 p.on('console',m=>{if(m.text().startsWith('CSP-TRACE'))console.log(m.text())});
 await p.route(/^https?:/,async route=>{
  const r=route.request(),u=new URL(r.url());
  if(u.origin==='https://fonts.googleapis.com'&&u.pathname==='/css2')return route.fulfill({status:200,contentType:'text/css',body:''});
  if(u.origin!==origin||r.method()!=='GET'){out.push(u.origin);return route.abort();}
  if(u.pathname.startsWith('/tarot-ink/plates/'))plates.push(u.pathname);
  const path=({'/':'/index.html','/start/':'/start/index.html','/tarot-ink/':'/tarot-ink/index.html'})[u.pathname]??u.pathname;
  if(!/^\/(?:index\.html|start\/index\.html|assets\/[\w.-]+|brand\/[\w.-]+|tarot-ink\/(?:[\w.-]+|plates\/[\w.-]+))$/.test(path))return route.fulfill({status:404});
  return route.fulfill({path:resolve(dir,'.'+path),headers:path.endsWith('.html')?{'content-security-policy':csp}:{}});
 });
 const go=async loc=>width<900?loc.tap():loc.click();
 await p.goto(origin+'/start/');await go(p.locator('#categories a[href="#category/fortune"]'));
 await p.getByRole('heading',{name:'命理與占卜',exact:true}).waitFor();
 await go(p.getByRole('link',{name:/^免費塔羅/}));
 await p.waitForURL(origin+'/#tool/tarot');await p.getByRole('heading',{name:'免費塔羅',exact:true}).waitFor();
 assert.equal(plates.length,0);
 await go(p.getByRole('link',{name:'開啟動態牌組'}));await p.waitForURL(origin+'/tarot-ink/');
 assert.equal(await p.locator('#cardChoice option').count(),78);
 assert(await p.evaluate(()=>reduce.matches&&running));
 await go(p.locator('#threeMode'));
 const slots=p.locator('.spread-slot');
 for(const i of [2,0,1]){await go(slots.nth(i));await p.waitForFunction(j=>spread[j].revealed&&!busy,i);}
 assert.equal(await p.evaluate(()=>new Set(spread.map(x=>x.id)).size),3);
 const initial=await p.evaluate(()=>spread.map(x=>[x.id,x.pose]));
 await go(slots.nth(2));assert.equal(await p.locator('#card').getAttribute('data-orientation'),initial[2][1]);
 await p.waitForFunction(()=>front.naturalWidth===416);
 assert(await p.evaluate(()=>innerWidth===document.documentElement.scrollWidth));assert(new Set(plates).size<8);
 await go(p.locator('#pause'));assert(await p.evaluate(()=>!running&&raf===0));
 await go(p.locator('#pause'));await p.waitForFunction(()=>running&&raf>0);
 assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage).filter(x=>x.toLowerCase().includes('tarot'))),[]);
 await go(p.getByRole('link',{name:'返回免費塔羅'}));await p.waitForURL(origin+'/#tool/tarot');
 await p.getByRole('heading',{name:'免費塔羅',exact:true}).waitFor();
 assert.deepEqual(errs,[]);assert.deepEqual(out,[]);
 console.log('PASS',wk?'WebKit':'Chromium',width,'landing → native tarot → 78-card route → native tarot; strict CSP, touch, no persistence; loaded',new Set(plates).size,'plates');
 await p.close();
}}finally{await b.close()}
