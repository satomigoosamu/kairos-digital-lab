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
   const input=p.getByLabel('想問的事（選填）'), section=p.locator('#spreadSummary'), slots=p.locator('.spread-slot');
   const summaryText=id=>p.locator('#spreadSummary'+id).textContent();
   assert.equal(await section.count(),1,'三張牌合讀區塊必須存在');
   assert.equal(await p.locator('#cardChoice').count(),0,'不可加回手動選牌');
   assert(await section.isHidden());
   await go(p.locator('#card'));await p.waitForFunction(()=>shown&&!busy);
   const single=()=>p.locator('#card').evaluate(el=>[el.dataset.card,el.dataset.orientation,el.dataset.side]);
   const singleBefore=await single();
   await input.fill('我最近要不要轉職？');await go(btn('套用問題'));await go(btn('事業'));
   await go(btn('三張牌陣'));assert(await section.isHidden());
   for(const i of [2,0]){
    await go(slots.nth(i));await p.waitForFunction(j=>spread[j].revealed&&!busy,i);
    assert(await section.isHidden());
   }
   await go(slots.nth(1));await section.waitFor({state:'visible'});
   await p.waitForFunction(()=>!busy&&spread.every(x=>x.revealed));
   const sig=()=>p.evaluate(()=>JSON.stringify(spread)), before=await sig();
   assert.equal(await p.evaluate(()=>{
    const focus=get('spreadSummaryFocus').textContent,step=get('spreadSummaryStep').textContent;
    const clues=spread.slice(0,2).map(x=>cards[x.id][x.pose][0]);
    return new Set(spread.map(x=>x.id)).size===3&&focus.includes(clues[0])&&focus.includes(clues[1])&&focus.indexOf(clues[0])<=focus.lastIndexOf(clues[1])&&step.includes(cards[spread[2].id].name)&&step.includes('逆位');
   }),true);
   const near=await summaryText('Action');assert.match(near,/先找證據.*職缺/);
   await go(btn('未來・1–3 個月'));assert.match(await summaryText('Action'),/兩個檢查點/);assert.equal(await sig(),before);
   await input.fill('我和對方冷戰，要怎麼和好？');await go(btn('套用問題'));await go(btn('愛情'));
   assert.match(await summaryText('Period'),/關係修復/);
   assert.match(await summaryText('Action'),/相處做法/);assert.equal(await sig(),before);
   await go(btn('清除'));assert.equal(await input.inputValue(),'');
   assert.doesNotMatch(await summaryText('Period'),/關係修復/);assert.equal(await sig(),before);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&localStorage.length===0&&sessionStorage.length===0));
   await go(btn('單張牌'));assert(await section.isHidden());assert.deepEqual(await single(),singleBefore);
   await go(btn('三張牌陣'));assert(await section.isVisible());assert.equal(await sig(),before);
   await go(btn('重新抽牌'));assert(await section.isHidden());assert.equal(await summaryText('Action'),'');
   assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
   console.log('PASS',wk?'WebKit':'Chromium',width,'reveal 3→1→2 / fixed order / period and topic / redraw / single / no external requests or storage');
  }finally{await p.close();}
 }
 }finally{await browser.close();}
})();
