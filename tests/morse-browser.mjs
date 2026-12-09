import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer,preview} from 'vite';
import {webkit,chromium} from 'playwright';
import {expect} from 'playwright/test';
const opts={host:'127.0.0.1',port:0};
const release=process.argv.includes('--release');
const dev=release?null:await createServer({server:opts});
if(dev)await dev.listen();
const policy=release?readFileSync('dist/_headers','utf8').match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)?.[1]?.trim():null;
if(release&&!policy)throw new Error('Missing release CSP');
const prod=await preview({preview:policy?{...opts,headers:{'Content-Security-Policy':policy}}:opts});
const url=s=>'http://127.0.0.1:'+s.httpServer.address().port+'/';
let fail=0;
try{
const targets=release?[['Chromium build',chromium,url(prod)]]:[['Chromium StrictMode',chromium,url(dev)],['WebKit build',webkit,url(prod)]];
for(const [name,engine,site] of targets){
 const b=await engine.launch(engine===chromium?{headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})}:{headless:true});
 try{
 const btn=(p,name)=>p.getByRole('button',{name,exact:true}), open=async p=>{await btn(p,'模組中心').click();await p.getByRole('searchbox',{name:'搜尋工具'}).fill('Ｍｏｒｓｅ');await btn(p,'開啟摩斯電碼').click()};
 const nav=(p,label)=>p.getByRole('navigation',{name:'主模式'}).getByRole('button',{name:label,exact:true}).click();
 const sub=(p,label)=>p.getByRole('navigation',{name:'子模式'}).getByRole('button',{name:label,exact:true}).click();
 async function run(label,fn){
  if(!release && process.env.R4_CASE && !label.startsWith(process.env.R4_CASE))return;
  const c=await b.newContext({viewport:{width:390,height:850},serviceWorkers:'block'});
  const external=new Set();
  await c.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.origin===new URL(site).origin)return r.continue();
   external.add(u.origin);return r.abort();
  });
  if(engine===chromium)await c.grantPermissions(['clipboard-read','clipboard-write']);
  const p=await c.newPage(),errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   window.cspViolations=[];
   document.addEventListener('securitypolicyviolation',e=>window.cspViolations.push(e.violatedDirective));
   window.audioProbe={notes:0,close:0};const AC=window.AudioContext;
   const oscillator=AC.prototype.createOscillator,close=AC.prototype.close;
   AC.prototype.createOscillator=function(...a){window.audioProbe.notes++;return oscillator.apply(this,a)};
   AC.prototype.close=async function(...a){const result=await close.apply(this,a);window.audioProbe.close++;return result};
  });
  try{await p.goto(site);await open(p);await p.getByRole('heading',{name:'摩斯電碼',exact:true}).waitFor();await fn(p);assert.deepEqual(errors,[]);if(release)assert.deepEqual(await p.evaluate(()=>window.cspViolations),[]);assert.ok([...external].every(x=>['https://fonts.googleapis.com','https://fonts.gstatic.com'].includes(x)),JSON.stringify([...external]));console.log(JSON.stringify({name,label,status:'PASS',engine:b.version()}))}
  catch(e){fail++;console.log(JSON.stringify({name,label,status:'FAIL',reason:e.message,errors}))}
  finally{await c.close()}
 }
 const subAfterLearning=async(p,label)=>{await nav(p,'學習');await sub(p,label)};
 const choose=(p,x)=>p.locator('#lookup').selectOption(x);
 const convert=async(p,text)=>{await p.locator('#convert-input').fill(text);await btn(p,'轉換').last().click()};
 await run('learning six courses and isolated lifecycle',async p=>{
  for(const [i,n] of [2,4,8,12,10,36].entries()){
   await p.locator('#course').selectOption(String(i));
   await expect(p.locator('.morse article button[aria-pressed]')).toHaveCount(n);
  }
  await btn(p,'E').click();await expect(p.locator('#learn')).toHaveText('E ·');
 });
 await run('code tree path and undo',async p=>{
  await sub(p,'電碼樹');await btn(p,'長音').click();await btn(p,'長音').click();await btn(p,'長音').click();await expect(p.locator('#letter')).toHaveText('O');await btn(p,'退格').click();await expect(p.locator('#letter')).toHaveText('M');
 });
 await run('board free composition and isolated practice',async p=>{
  await sub(p,'互動電路板');await expect(p.locator('svg [data-letter]')).toHaveCount(26);
  await btn(p,'電路板短音').click();await btn(p,'確認字母').click();
  await choose(p,'T');await btn(p,'確認字母').click();await btn(p,'單字空格').click();
  await choose(p,'A');await btn(p,'確認字母').click();await expect(p.locator('#board-text')).toHaveText('ET A');await expect(p.locator('#board-code')).toHaveText('· − / ·−');
  await btn(p,'電路板練習').click();await btn(p,'電路板短音').click();await btn(p,'確認字母').click();
  await expect(p.locator('#board-score')).toHaveText('0/1 字母正確');
  for(let i=0;i<4;i++)await btn(p,'電路板短音').click();
  await btn(p,'確認字母').click();await expect(p.locator('#board-text')).toHaveText('H');
  await btn(p,'自由編譯').click();await expect(p.locator('#board-text')).toHaveText('ET A');
  await p.locator('.morse article summary').click();
  p.once('dialog',d=>d.dismiss());await btn(p,'清空訊息').click();await expect(p.locator('#board-text')).toHaveText('ET A');
  p.once('dialog',d=>d.accept());await btn(p,'清空訊息').click();await expect(p.locator('#board-text')).toHaveText('尚未輸入');
 });
 await run('encode practice scores once and persists only its scope',async p=>{
  await p.evaluate(()=>localStorage.setItem('synthetic-existing','keep'));
  await nav(p,'練習');const q=await p.locator('#question').innerText();
  await p.locator('#answer').fill(q==='E'?'.':'-');await p.locator('#answer').press('Enter');
  await expect(p.locator('#stats')).toHaveText('1/1 題正確');await expect(btn(p,'提交')).toHaveCount(0);
  await btn(p,'下一題').click();await expect(p.locator('#answer')).toBeFocused();
  const stored=await p.evaluate(()=>JSON.parse(localStorage.getItem('kdl.morse.v1')));assert.equal(stored.progress.encode.total.attempted,1);
  await p.reload();await open(p);await nav(p,'練習');await expect(p.locator('#stats')).toHaveText('1/1 題正確');
  assert.equal(await p.evaluate(()=>localStorage.getItem('synthetic-existing')),'keep');
 });
 await run('decode practice and listen concealment',async p=>{
  await nav(p,'練習');await sub(p,'電碼轉文字練習');
  const q=await p.locator('#question').innerText();await p.locator('#answer').fill(q==='·'?'E':'T');await btn(p,'提交').click();await expect(p.locator('#stats')).toHaveText('1/1 題正確');
  await sub(p,'聽音辨識');await expect(p.locator('#question')).toHaveText('聽音辨識');await expect(p.locator('#feedback')).toHaveText('');
  await btn(p,'播放題目').click();await expect(p.locator('#audio-status')).toHaveText('播放完成',{timeout:8500});await expect(p.locator('#feedback')).toHaveText('');
 });
 await run('telegraph short, long and blur cancellation',async p=>{
  await nav(p,'電報機');const hold=p.locator('#hold');
  await hold.focus();await p.keyboard.down('Space');await new Promise(r=>setTimeout(r,100));await p.keyboard.up('Space');await expect(p.locator('#letter')).toHaveText('E');
  await hold.focus();await p.keyboard.down('Space');await new Promise(r=>setTimeout(r,310));await p.keyboard.up('Space');await expect(p.locator('#letter')).toHaveText('A');
  await hold.focus();await p.keyboard.down('Space');await btn(p,'退格').focus();await p.keyboard.up('Space');
  await expect(hold).toHaveAttribute('aria-pressed','false');await expect(p.locator('#letter')).toHaveText('A');
 });
 await run('convert and invalidate stale result',async p=>{
  await nav(p,'轉換');await convert(p,'HELLO');await expect(p.locator('#convert-result')).toHaveText('.... . .-.. .-.. ---');
  await p.getByLabel('轉換方向').selectOption('from');await convert(p,'.... . .-.. .-.. ---');await expect(p.locator('#convert-result')).toHaveText('HELLO');
  await p.locator('#convert-input').fill('你');await expect(p.locator('#convert-result')).toHaveText('');await expect(btn(p,'複製')).toHaveCount(0);
 });
 await run('leave entry closes playing audio and restarts clean',async p=>{
  await nav(p,'轉換');await convert(p,'HELLO MORSE LAB');await btn(p,'播放轉換結果').click();await p.waitForFunction(()=>audioProbe.notes>0);
  await btn(p,'返回模組中心').click();await expect(p.locator('.morse')).toHaveCount(0);await expect(btn(p,'開啟摩斯電碼')).toBeFocused();await expect(p.getByRole('searchbox',{name:'搜尋工具'})).toHaveValue('Ｍｏｒｓｅ');await p.waitForFunction(()=>audioProbe.close===1);
  await open(p);await expect(p.locator('#learn')).toBeVisible();await expect(p.locator('#audio-status')).toHaveText('待命');
 });
 await run('320px eight modes and board at 390/768/1440: width fit and 48px button targets',async p=>{
  await p.setViewportSize({width:320,height:850});
  const check=async()=>assert.deepEqual(await p.evaluate(()=>({
    viewportFits:document.documentElement.scrollWidth<=innerWidth,
    undersizedButtons:[...document.querySelectorAll('.morse button')]
      .filter(b=>b.getClientRects().length && (b.getBoundingClientRect().width<48||b.getBoundingClientRect().height<48))
      .map(b=>b.getAttribute('aria-label')||b.textContent)
  })),{viewportFits:true,undersizedButtons:[]});
  await check();for(const m of ['電碼樹','互動電路板']){await sub(p,m);await check()}
  await nav(p,'練習');await check();for(const m of ['電碼轉文字練習','聽音辨識']){await sub(p,m);await check()}
  await nav(p,'電報機');await check();await nav(p,'轉換');await check();
  await subAfterLearning(p,'互動電路板');
  for(const width of [390,768,1440]){
    await p.setViewportSize({width,height:850});await check();
    if(process.env.MORSE_SCREENSHOT_DIR&&width!==768){
      await p.locator('.morse').screenshot({path:process.env.MORSE_SCREENSHOT_DIR+'/'+(engine===chromium?'chromium':'webkit')+'-board-'+width+'.png'});
    }
  }
 });

 await run('extra audio cap gives visible reason without scheduling',async p=>{
  await nav(p,'轉換');await convert(p,'0'.repeat(80));await expect(p.locator('#convert-result')).not.toHaveText('');
  await btn(p,'播放轉換結果').click();await expect(p.locator('#audio-status')).toContainText('30 秒');
  assert.equal(await p.evaluate(()=>audioProbe.notes),0);
 });
 await run('extra clear rejects cancellation and touches only Morse storage',async p=>{
  await p.evaluate(()=>localStorage.setItem('synthetic-existing','keep'));
  await btn(p,'設定').click();await p.locator('#morse-settings summary').click();
  await p.getByRole('slider',{name:/速度/}).press('End');assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('kdl.morse.v1')).settings.wpm),20);
  p.once('dialog',d=>d.dismiss());await btn(p,'清除紀錄').click();await expect(p.getByRole('slider',{name:/速度/})).toHaveValue('20');
  p.once('dialog',d=>d.accept());await btn(p,'清除紀錄').click();
  assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('kdl.morse.v1'),localStorage.getItem('synthetic-existing')]),[null,'keep']);
  await expect(p.getByRole('slider',{name:/速度/})).toHaveValue('12');
 });
 await run('KDL entry focus, pin, theme, reload and study isolation',async p=>{
   const heading=p.getByRole('heading',{name:'摩斯電碼',exact:true});
   await expect(heading).toBeFocused();
   await expect(p.getByRole('button',{name:/新增考試專案/})).toHaveCount(0);
   assert.equal(await p.evaluate(()=>localStorage.getItem('kdl.morse.v1')),null);
   await expect(p.locator('.morse')).toHaveClass(/dark/);
   await p.getByRole('button',{name:/切換至暖紙白/}).click();
   await expect(p.locator('.morse')).not.toHaveClass(/dark/);
   await btn(p,'設定').click();
   await p.getByRole('slider',{name:/速度/}).press('End');
   await nav(p,'轉換');await convert(p,'SOS');
   await p.locator('#morse-settings summary').click();
   p.once('dialog',x=>x.accept());await btn(p,'重新載入').click();
   await expect(heading).toBeFocused();await expect(p.locator('#learn')).toBeVisible();
   await expect(p.getByRole('slider',{name:/速度/})).toBeHidden();await btn(p,'設定').click();
   await expect(p.getByRole('slider',{name:/速度/})).toHaveValue('20');
   await btn(p,'我的工作台').click();await btn(p,'調整常用工具').click();
   await p.getByRole('checkbox',{name:'摩斯電碼',exact:true}).check();
   await btn(p,'完成調整').click();await btn(p,'開啟摩斯電碼').click();
   await expect(heading).toBeFocused();
   await btn(p,'學習工具').click();await expect(heading).toHaveCount(0);
   await expect(p.getByRole('button',{name:/新增考試專案/})).toHaveCount(0);
   await expect(p.getByRole('button',{name:'匯入題庫'})).toBeVisible();
 });

 const signal=p=>p.locator('#audio-status');
 const phase=async(p,value,label)=>{await expect(signal(p)).toHaveAttribute('data-signal',value);await expect(signal(p)).toHaveText(label)};
 const direction=async p=>{await nav(p,'轉換');await convert(p,'HELLO MORSE LAB')};
 await run('mobile hierarchy: settings optional and stop next to play',async p=>{
   await p.setViewportSize({width:320,height:680});
   const settings=btn(p,'設定'),speed=p.getByRole('slider',{name:/速度/});
   await expect(settings).toHaveAttribute('aria-expanded','false');await expect(speed).toBeHidden();
   await settings.press('Enter');await expect(speed).toBeVisible();await speed.focus();
   await speed.press('Escape');await expect(settings).toBeFocused();await expect(speed).toBeHidden();
   await nav(p,'轉換');
   await expect(btn(p,'播放轉換結果')).toHaveCount(0);
   await expect(p.locator('.morse article').getByRole('button',{name:'複製',exact:true})).toHaveCount(0);
   await convert(p,'HELLO MORSE LAB');
   const play=btn(p,'播放轉換結果'), stop=btn(p,'停止播放');
   await expect(stop).toHaveCount(0);await play.click();await phase(p,'playing','播放中');
   const group=p.getByRole('group',{name:'播放控制',exact:true});
   await expect(group.getByRole('button',{name:'停止播放'})).toBeVisible();
   assert.ok(await group.getByRole('button',{name:'播放轉換結果'}).isVisible());
   await stop.press('Enter');await phase(p,'stopped','已停止');await expect(play).toBeFocused();
   await expect(speed).toBeHidden();
 });
 await run('mobile hierarchy: practice next replaces submit with focus',async p=>{
   await nav(p,'練習');const q=await p.locator('#question').innerText();
   await expect(btn(p,'下一題')).toHaveCount(0);
   await p.locator('#answer').fill(q==='E'?'.':'-');await p.locator('#answer').press('Enter');
   await expect(btn(p,'提交')).toHaveCount(0);await expect(btn(p,'下一題')).toBeFocused();
   await btn(p,'下一題').press('Enter');await expect(p.locator('#answer')).toBeFocused();
   await expect(p.locator('#stats')).toHaveText('1/1 題正確');
 });
 await run('mobile hierarchy: board emphasizes signals and guards invalid spaces',async p=>{
   await sub(p,'互動電路板');await p.setViewportSize({width:320,height:680});
   const dot=btn(p,'電路板短音'),dash=btn(p,'電路板長音'),commit=btn(p,'確認字母');
   await expect(commit).toBeDisabled();await expect(btn(p,'清空訊息')).toBeHidden();await expect(btn(p,'重置路徑')).toBeHidden();
   const [x,y,z,map]=await Promise.all([dot.boundingBox(),dash.boundingBox(),commit.boundingBox(),p.locator('.board-svg').boundingBox()]);
   assert.ok(x&&y&&z&&map&&x.height>z.height&&y.height>z.height&&x.y===y.y&&x.width>=48&&y.width>=48&&x.y<map.y);
   await expect(btn(p,'播放路徑')).toHaveCount(0);
   await dot.click();await expect(commit).toBeEnabled();await commit.click();
   await expect(btn(p,'單字空格')).toBeEnabled();
   await btn(p,'電路板練習').click();await expect(btn(p,'單字空格')).toBeDisabled();
 });
 await run('signal ready and reduced motion in both themes',async p=>{
   await phase(p,'idle','待命');await p.emulateMedia({reducedMotion:'reduce'});
   const check=async()=>{
     await direction(p);await btn(p,'播放轉換結果').click();await phase(p,'playing','播放中');
     assert.equal(await signal(p).evaluate(x=>getComputedStyle(x,'::before').animationName),'none');
     await btn(p,'停止播放').click();await phase(p,'stopped','已停止');
   };
   for(const width of [320,390,768,1440]){await p.setViewportSize({width,height:850});await check();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
   await p.getByRole('button',{name:/切換至暖紙白/}).click();
   for(const width of [320,390,768,1440]){await p.setViewportSize({width,height:850});await check();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
   // 200% text-resize simulation, not a device or browser zoom claim.
   await p.setViewportSize({width:640,height:900});
   await p.evaluate(()=>{document.documentElement.style.fontSize='200%'});
   await check();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 });
 await run('signal remains beside board playback controls at 320px',async p=>{
   await p.setViewportSize({width:320,height:850});await sub(p,'互動電路板');
   await btn(p,'電路板短音').click();await phase(p,'idle','待命');
   const mark=await signal(p).boundingBox(), control=await btn(p,'播放路徑').boundingBox();
   assert.ok(mark && control && Math.abs(mark.y-control.y)<150);
 });
 await run('signal follows actual audio scheduling and completed outcome',async p=>{
   await p.evaluate(()=>{const AC=window.AudioContext;const resume=AC.prototype.resume;AC.prototype.resume=function(...a){return new Promise((resolve,reject)=>{window.releaseAudio=()=>resume.apply(this,a).then(resolve,reject)});};});
   await direction(p);await btn(p,'播放轉換結果').click();await phase(p,'starting','準備播放');
   assert.equal(await p.evaluate(()=>audioProbe.notes),0);
   await p.evaluate(()=>releaseAudio());await phase(p,'playing','播放中');
   assert.ok(await p.evaluate(()=>audioProbe.notes)>0);
   if(process.env.MORSE_SIGNAL_SCREENSHOT_DIR)await signal(p).screenshot({path:process.env.MORSE_SIGNAL_SCREENSHOT_DIR+'/'+(engine===chromium?'chromium':'webkit')+'-playing.png'});
   await nav(p,'學習');await phase(p,'idle','待命');
 });
 await run('signal completed, muted and failed states do not glow',async p=>{
   await btn(p,'播放字元').click();await phase(p,'ended','播放完成');
   await btn(p,'設定').click();
   await p.getByRole('slider',{name:/音量/}).press('Home');
   await btn(p,'播放字元').click();await phase(p,'muted','音量為 0');
   await p.getByRole('slider',{name:/音量/}).press('End');
   await p.evaluate(()=>{window.AudioContext.prototype.resume=()=>Promise.reject(new Error('Synthetic audio denied'))});
   await btn(p,'播放字元').click();await phase(p,'error','無法播放音訊。');
   assert.equal(await signal(p).evaluate(x=>getComputedStyle(x,'::before').opacity),'0');
 });
 await run('signal ignores obsolete callbacks after stopping and restarting',async p=>{
   await p.evaluate(()=>{const AC=window.AudioContext;const resume=AC.prototype.resume;window.releases=[];AC.prototype.resume=function(...a){return new Promise((resolve,reject)=>{window.releases.push(()=>resume.apply(this,a).then(resolve,reject));});};});
   await direction(p);await btn(p,'播放轉換結果').click();await phase(p,'starting','準備播放');
   await btn(p,'停止播放').click();await phase(p,'stopped','已停止');
   await btn(p,'播放轉換結果').click();await phase(p,'starting','準備播放');
   await p.evaluate(()=>releases[0]());await phase(p,'starting','準備播放');
   await p.evaluate(()=>releases[1]());await phase(p,'playing','播放中');
   await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
   await phase(p,'idle','待命');await p.waitForFunction(()=>audioProbe.close===2);
 });
 await run('signal follows telegraph keyboard pointer and cancel',async p=>{
   await nav(p,'電報機');
   const hold=p.locator('#hold');await hold.focus();await p.keyboard.down('Space');await phase(p,'keying','發報中');
   await p.keyboard.up('Space');await phase(p,'idle','待命');
   const pos=await hold.boundingBox();assert.ok(pos);await p.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2);await p.mouse.down();
   await phase(p,'keying','發報中');
   await p.evaluate(()=>document.querySelector('#hold').dispatchEvent(new PointerEvent('pointercancel',{bubbles:true})));
   await phase(p,'idle','待命');await p.mouse.up();
   if(process.env.MORSE_SIGNAL_SCREENSHOT_DIR)await signal(p).screenshot({path:process.env.MORSE_SIGNAL_SCREENSHOT_DIR+'/'+(engine===chromium?'chromium':'webkit')+'-idle.png'});
 });

 if(engine===chromium)await run('native clipboard and temporary input is not retained',async p=>{
   await nav(p,'轉換');await convert(p,'KDL');
   await btn(p,'複製').click();await expect(p.locator('#notice')).toHaveText('已複製');
   assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'-.- -.. .-..');
   await p.getByLabel('轉換方向').selectOption('from');await expect(p.locator('#notice')).toHaveText('');
   assert.equal(await p.evaluate(()=>localStorage.getItem('kdl.morse.v1')),null);
   await btn(p,'返回模組中心').click();await open(p);await nav(p,'轉換');
   await expect(p.locator('#convert-input')).toHaveValue('');
 });
 }finally{await b.close()}
}
}finally{await dev?.close();await new Promise(r=>prod.httpServer.close(r));}
if(fail)process.exitCode=1;
