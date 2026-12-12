import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const origin='https://kdl-summary.test';
const csp=fs.readFileSync('dist/_headers','utf8').match(/Content-Security-Policy:[ \t]*(.+)/i)[1].trim();
const wk=process.argv.includes('--webkit');
await (async()=>{
 const browser=await (wk?webkit:chromium).launch(wk?{executablePath:process.env.WEBKIT}:{executablePath:process.env.BROWSER_EXE,args:['--no-sandbox']});
 try{
 for(const width of wk?[390,844]:[320,390,1440]){
  const p=await browser.newPage({viewport:{width,height:width===844?390:840},hasTouch:width<900,isMobile:width<900,reducedMotion:'reduce'});
  try{
   const errors=[],external=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(/content security policy|violat.*directive/i.test(m.text()))errors.push(m.text());});
   await p.route(/^https?:/,async route=>{
    const req=route.request(),u=new URL(req.url());
    const f=u.pathname==='/tarot-ink/'?'/tarot-ink/index.html':u.pathname;
    if(u.origin!==origin||req.method()!=='GET'||u.search||!/^\/tarot-ink\/(?:[\w.-]+|plates\/[\w.-]+)$/.test(f)){
      external.push(req.url());return route.abort();
    }
    return route.fulfill({path:path.resolve('dist','.'+f),headers:f.endsWith('.html')?{'content-security-policy':csp}:{}});
   });
   await p.addInitScript(()=>{Math.random=()=>0.75;});
   await p.goto(origin+'/tarot-ink/');
   assert(csp.includes("script-src 'self'"));
   const btn=n=>p.getByRole('button',{name:n,exact:true}), go=l=>width<900?l.tap():l.click();
   const slots=p.locator('.spread-slot');
   const detailJump=btn('看這張解讀'), wholeJump=btn('看三張合看'), returnJump=btn('回牌陣');
   const small=width<=650;
   assert.equal(await detailJump.isVisible(),false);
   await go(btn('三張牌陣'));
   assert.equal(await detailJump.isVisible(),false);
   assert.equal(await returnJump.isVisible(),false);
   for(const i of [2,0,1]){
    await go(slots.nth(i));await p.waitForFunction(j=>spread[j].revealed&&!busy,i);
    assert.equal(await detailJump.isVisible(),small,'翻牌後，手機應能從牌陣直接看解讀');
    assert.equal(await returnJump.isVisible(),small);
    assert.equal(await wholeJump.isVisible(),small&&i===1);
    if(small){
     const before=await p.evaluate(()=>JSON.stringify(spread));
     if(i===2) await detailJump.press('Enter'); else await go(detailJump);
     assert.equal(await p.evaluate(()=>document.activeElement.id),'readingTitle');
     assert(await p.locator('#readingTitle').evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
     await go(returnJump);
     assert(await slots.nth(i).evaluate(el=>document.activeElement===el));
     assert(await slots.nth(i).evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
     assert.equal(await p.evaluate(()=>JSON.stringify(spread)),before);
    }
   }
   if(small){
    await go(wholeJump);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'spreadSummaryTitle');
    assert(await p.locator('#spreadSummaryTitle').evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
   }
   await go(btn('重新抽牌'));
   for(const jump of [detailJump,wholeJump,returnJump])assert.equal(await jump.isVisible(),false);
   await go(btn('單張牌'));
   await go(p.locator('#card'));await p.waitForFunction(()=>shown&&!busy);
   assert.equal(await detailJump.isVisible(),false);
   assert.equal(await wholeJump.isVisible(),false);
   assert.equal(await returnJump.isVisible(),false);
   assert.equal(await p.locator('#cardChoice').count(),0);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&localStorage.length===0&&sessionStorage.length===0));
   assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
   console.log('PASS',wk?'WebKit':'Chromium',width,'mobile navigation / keyboard focus / reading and back / summary / desktop no extras / redraw');
  }finally{await p.close();}
 }
 }finally{await browser.close();}
})();
