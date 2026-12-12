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
   await p.addInitScript(()=>{
    const system=Date;
    window.issueTime=system.parse('2026-12-13T12:00:00Z');
    window.Date=class extends system {
     constructor(...args){if(args.length)super(...args);else super(window.issueTime);}
     static now(){return window.issueTime;}
    };
   });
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
   const wheel=p.locator('#star-wheel'),dial=p.locator('#signs');
   const wheelAngle=async()=>parseFloat(await wheel.evaluate(el=>getComputedStyle(el).getPropertyValue('--wheel-angle')));
   const spark=p.locator('.sky-star').first();
   assert.equal(await spark.evaluate(e=>getComputedStyle(e).animationName),'none');
   const comet=p.locator('.sky-comet').first(),glint=p.locator('.sky-glint').first();
   const haze=p.locator('.sky-haze'),marks=p.locator('.wheel-engraving');
   const animation=loc=>loc.evaluate(el=>getComputedStyle(el).animationName);
   assert.equal(await animation(comet),'none');
   assert.equal(await animation(haze),'none');
   const sparkleToggle=btn('星光特效');
   await p.emulateMedia({reducedMotion:'no-preference'});
   await p.waitForFunction(()=>document.querySelector('#star-wheel').dataset.sparkles==='true');
   assert.equal(await spark.evaluate(e=>getComputedStyle(e).animationName),'soft-starlight');
   await p.emulateMedia({reducedMotion:'reduce'});
   await p.waitForFunction(()=>document.querySelector('#star-wheel').dataset.sparkles==='false');
   await go(sparkleToggle);
   assert.equal(await spark.evaluate(e=>getComputedStyle(e).animationName),'soft-starlight');
   assert.equal(await sparkleToggle.getAttribute('aria-pressed'),'true');
   assert.equal(await animation(comet),'sky-comet-pass');
   assert.equal(await animation(glint),'star-glint');
   assert.equal(await animation(haze),'sky-drift');
   await go(sparkleToggle);
   assert.equal(await spark.evaluate(e=>getComputedStyle(e).animationName),'none');
   assert.equal(await animation(comet),'none');
   const baseMark=await marks.evaluate(el=>getComputedStyle(el).transform);
   await go(btn('向右轉'));assert.equal(await wheelAngle(),30);
   assert.notEqual(await marks.evaluate(el=>getComputedStyle(el).transform),baseMark);
   await btn('牡羊座').press('ArrowLeft');assert.equal(await wheelAngle(),0);
   assert.equal(await btn('今日').count(),0);
   await wheel.scrollIntoViewIfNeeded();
   const box=await wheel.boundingBox();
   const cx=box.x+box.width/2,cy=box.y+box.height/2,radius=box.width*.41;
   const pt=a=>[cx+Math.cos(a)*radius,cy+Math.sin(a)*radius];
   const start=pt(-Math.PI/2),middle=pt(-Math.PI/4),end=pt(0);
   if(width<900&&!wk){
    const dev=await p.context().newCDPSession(p);
    const touch=(type,points)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y])=>({x,y}))});
    await touch('touchStart',[start]);await touch('touchMove',[middle]);await touch('touchMove',[end]);await touch('touchEnd',[]);
    await dev.detach();
   }else{
    await p.mouse.move(...start);await p.mouse.down();await p.mouse.move(...middle,{steps:4});await p.mouse.move(...end,{steps:4});await p.mouse.up();
   }
   assert.ok(Math.abs(await wheelAngle()-90)<5,'drag actually turns the dial');
   assert.equal(await btn('今日').count(),0,'drag from a sign must not select it');
   assert(await dial.locator('button').evaluateAll(es=>es.every(e=>{const r=e.getBoundingClientRect();return r.width>=43&&r.height>=43&&r.left>=0&&r.right<=innerWidth;})));
   assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
   assert.equal(await p.locator('input').count(),0);
   const daily=p.locator('#letter-action'),weekly=p.locator('#week-scenes');
   const themes=p.locator('#theme-list details');
   const note=n=>themes.nth(n).locator('[data-sign-note]');
   await btn('牡羊座').press('Enter');
   assert.equal(await btn('牡羊座').getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('button[data-topic]').count(),0);
   assert.equal(await themes.count(),3);
   assert.equal(await p.locator('#theme-list details[open]').count(),0);
   assert.match(await daily.textContent(),/約會.*工作/);
   const aries=await daily.textContent();
   const halo=()=>dial.locator('button[aria-pressed=true]').evaluate(el=>getComputedStyle(el,'::after').animationName);
   assert.equal(await halo(),'none');
   await go(sparkleToggle);
   await go(btn('雙魚座'));
   assert.equal(await halo(),'sign-halo');
   await go(sparkleToggle);
   assert.equal(await halo(),'none');
   await go(btn('雙魚座'));
   assert.notEqual(await daily.textContent(),aries);
   await go(btn('牡羊座'));
   assert.equal(await p.locator('#issue-date').textContent(),'2026/12/13');
   assert.equal(await p.locator('#letter-headline').textContent(),'把時間留給自己');
   assert.equal(await p.locator('#sigil svg circle').count(),4);
   assert.equal(await p.locator('#sigil svg path').evaluate(el=>getComputedStyle(el).animationName),'none');
   await p.emulateMedia({reducedMotion:'no-preference'});
   assert.equal(await p.locator('#sigil svg path').evaluate(el=>getComputedStyle(el).animationName),'trace-sign');
   await p.emulateMedia({reducedMotion:'reduce'});
   await p.evaluate(()=>{window.issueTime=Date.parse('2026-12-13T16:00:00Z');window.dispatchEvent(new Event('pageshow'));});
   assert.equal(await p.locator('#issue-date').textContent(),'2026/12/14');
   assert.equal(await p.locator('#letter-headline').textContent(),'先把問題問清楚');
   assert.match(await daily.textContent(),/在乎的人.*工作/);
   await themes.nth(1).locator('summary').press('Enter');
   assert.equal(await note(1).isVisible(),true);
   assert.match(await note(1).textContent(),/約個時間/);
   await go(themes.nth(2).locator('summary'));
   assert.equal(await p.locator('#theme-list details[open]').count(),1);
   assert.equal(await note(1).isVisible(),false);
   await go(btn('本週'));
   assert.equal(await weekly.locator('li:visible').count(),3);
   assert.equal(await p.locator('#issue-date').textContent(),'2026/12/14－12/20');
   assert.match(await weekly.textContent(),/想見的人.*合作的人/);
   assert.equal(await note(2).isVisible(),true);
   await go(btn('雙魚座'));
   assert.equal(await btn('牡羊座').getAttribute('aria-pressed'),'false');
   assert.equal(await btn('雙魚座').getAttribute('aria-pressed'),'true');
   assert.equal(await btn('本週').getAttribute('aria-pressed'),'true');
   assert.match(await note(2).textContent(),/兩個問題/);
   for(const item of await sign.all()){await go(item);assert.ok((await note(2).textContent()).length>15);}
   if(process.env.ZODIAC_SHOTS&&[390,1440].includes(width)&&!wk){
    await p.screenshot({path:`${process.env.ZODIAC_SHOTS}/week-${width}.png`,fullPage:true});
    await go(btn('今日'));
    await p.screenshot({path:`${process.env.ZODIAC_SHOTS}/letter-${width}.png`,fullPage:true});
    await go(btn('本週'));
   }
   await p.evaluate(()=>{window.issueTime=Date.parse('2026-12-27T16:00:00Z');window.dispatchEvent(new Event('pageshow'));});
   assert.match(await p.locator('#reading-text').textContent(),/未刊/);
   assert.equal(await weekly.isVisible(),false);
   await go(btn('今日'));
   assert.equal(await p.locator('#daily-letter').isVisible(),false);
   assert.equal(await note(2).isVisible(),true);
   assert.equal(await p.locator('[data-edition-tip]:visible').count(),0);
   await go(p.locator('.sign-index summary'));
   const list=p.getByRole('group',{name:'星座清單'});
   assert.equal(await list.getByRole('button').count(),12);
   const taurus=list.getByRole('button',{name:'金牛座',exact:true});
   await go(taurus);
   assert.equal(await taurus.getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('#signs button[aria-label="金牛座"]').getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('#wheel-selection').textContent(),'金牛座');
   await go(p.locator('.sign-index summary'));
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
   console.log('PASS Zodiac',wk?'WebKit':'Chromium',width,'dates / all signs / period and topic / entry points / motion / no overflow or storage');
  }finally{await p.close();}
 }
}finally{await b.close();}
