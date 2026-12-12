const pw=require(process.env.PLAYWRIGHT),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin='https://kdl-question.test', csp=fs.readFileSync('dist/_headers','utf8').match(/Content-Security-Policy:[ \t]*(.+)/i)[1].trim();
(async()=>{const e=process.argv[2],wk=e==='webkit';const b=await pw[e].launch(wk?{executablePath:process.env.WEBKIT}:{executablePath:process.env.CHROMIUM,args:['--no-sandbox']});try{
for(const width of wk?[390,844]:[320,390,1440]){
 const p=await b.newPage({viewport:{width,height:width===844?390:840},hasTouch:width<900,isMobile:width<900,reducedMotion:'reduce'});
 const errs=[],out=[];p.on('pageerror',x=>errs.push(x.message));p.on('request',r=>{if(/^https?:/.test(r.url())&&(new URL(r.url()).origin!==origin||r.method()!=='GET'))out.push(r.url());});
 await p.route(/^https?:/,async route=>{
  const u=new URL(route.request().url()),f=u.pathname==='/tarot-ink/'?'/tarot-ink/index.html':u.pathname;
  if(u.origin!==origin||!/^\/tarot-ink\/(?:[\w.-]+|plates\/[\w.-]+)$/.test(f))return route.abort();
  return route.fulfill({path:path.resolve('dist','.'+f),headers:f.endsWith('html')?{'content-security-policy':csp}:{}});
 });
 await p.addInitScript(()=>{Math.random=()=>0;});
 await p.goto(origin+'/tarot-ink/');
 assert(csp.includes("script-src 'self'"));await p.getByLabel('想問的事（選填）').waitFor();
 const btn=n=>p.getByRole('button',{name:n,exact:true}), go=l=>width<900?l.tap():l.click();
 const input=p.getByLabel('想問的事（選填）');
 await input.fill('我最近要不要轉職？');await go(btn('套用問題'));await go(btn('事業'));
 assert.equal(await p.locator('#cardChoice').count(),0);await p.locator('#card').press('Enter');await p.waitForFunction(()=>shown&&!busy);
 const short=await p.locator('#questionAdvice').textContent();assert(short.includes('職缺'));assert.match(await p.locator('#questionFocus').textContent(),/7 天.*轉職/);
 assert.match(await p.locator('#questionBridge').textContent(),/取捨/);
 const sig=()=>p.locator('#card').evaluate(el=>[el.dataset.card,el.dataset.orientation,el.dataset.side]);const old=await sig();
 await go(btn('未來・1–3 個月'));const longer=await p.locator('#questionAdvice').textContent();assert.notEqual(short,longer);assert.match(longer,/薪資條件/);
 assert.deepEqual(await sig(),old);
 await go(btn('三張牌陣'));await go(p.locator('.spread-slot').nth(2));await p.waitForFunction(()=>spread[2].revealed&&!busy);
 const s0=await p.evaluate(()=>JSON.stringify(spread));
 await input.fill('我和對方冷戰，要怎麼和好？');await go(btn('套用問題'));await go(btn('愛情'));
 assert.match(await p.locator('#questionFocus').textContent(),/1–3 個月.*關係修復/);
 assert.match(await p.locator('#questionAdvice').textContent(),/相處做法/);
 assert.equal(await p.evaluate(()=>JSON.stringify(spread)),s0);
 await go(btn('近期・7 天'));assert.match(await p.locator('#questionAdvice').textContent(),/時段/);
 assert.equal(await p.evaluate(()=>JSON.stringify(spread)),s0);
 await go(btn('清除'));assert.equal(await input.inputValue(),'');assert.match(await p.locator('#questionFocus').textContent(),/可以先做/);
 assert.equal(await p.evaluate(()=>JSON.stringify(spread)),s0);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth&&localStorage.length===0&&sessionStorage.length===0));
 await p.reload();assert.equal(await input.inputValue(),'');
 assert.deepEqual(out,[]);assert.deepEqual(errs,[]);console.log('PASS',e,width,'question/period/pose/spread/privacy');
 await p.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
