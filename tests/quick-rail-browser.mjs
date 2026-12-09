import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-quick-rail.test';
const csp=(await readFile(resolve(dir,'_headers'),'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
const b=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try{
 for(const width of wk?[390]:[320,390,1440]){
  const p=await b.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:800},colorScheme:width===390?'dark':'light',hasTouch:width<640,timezoneId:"Asia/Taipei"});
  const outside=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin==='https://fonts.googleapis.com'&&u.pathname==='/css2'&&req.method()==='GET')return route.fulfill({status:200,contentType:'text/css',body:''});
   if(u.origin!==origin||req.method()!=='GET'||req.postData()){outside.push(u.origin);return route.abort();}
   const field=u.pathname==='/'?'/index.html':u.pathname;
   if(!/^\/(?:index\.html|release\.json|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(field))return route.fulfill({status:404});
   return route.fulfill({path:resolve(dir,'.'+field),headers:field==='/index.html'?{'content-security-policy':csp}:{}});
  });
  await p.clock.install({time:new Date('2026-12-30T16:15:00Z')});
  const raw=JSON.stringify({version:1,notes:[],events:[
   {id:'1'.padStart(32,'0'),day:'2026-12-31',time:'01:15',title:'合成提醒',reminder:'hour',detail:''},
   {id:'2'.padStart(32,'0'),day:'2027-01-05',time:'09:00',title:'合成其他日期',reminder:'none',detail:''},
  ]});
  await p.addInitScript(raw=>localStorage.setItem('kdl.organizer.v1',raw),raw);
  await p.goto(origin);
  const btn=n=>p.getByRole('button',{name:n,exact:true});
  const rail=p.getByRole('navigation',{name:'工作台快捷欄',exact:true});
  assert.equal(await rail.count(),1,'workspace has a persistent utility rail');
  const rc=await rail.boundingBox();
  if(width<640)assert.ok(rc.y+rc.height>=799);else assert.ok(rc.x<=16&&rc.width<=60);
  assert.equal(await btn('快捷番茄鐘').count(),0);
  await btn('今日行程').click();
  const panel=p.getByRole('complementary',{name:'今日行程與提醒',exact:true});
  await panel.getByRole('heading',{name:'到點提醒',exact:true}).waitFor();
  assert.equal(await panel.evaluate(el=>el===document.activeElement),true);
  await panel.getByRole('list',{name:'今天的行程',exact:true}).getByText('合成提醒',{exact:true}).waitFor();
  assert.equal(await panel.getByText('合成其他日期',{exact:true}).count(),0);
  await p.keyboard.press('Escape');
  assert.equal(await panel.count(),0);
  assert.equal(await btn('今日行程').evaluate(el=>el===document.activeElement),true);
  assert.equal(await p.evaluate(()=>localStorage.getItem('kdl.organizer.v1')),raw);
  await btn('今日行程').click();
  await panel.getByRole('heading',{name:'今日行程',exact:true}).click();
  assert.equal(await panel.count(),1,'clicking inside the open panel keeps it open');
  const outsideHeading=p.getByRole('heading',{name:'還沒有題庫',exact:true});
  if(width<640)await outsideHeading.tap();else await outsideHeading.click();
  assert.equal(await panel.count(),0,'click or touch outside dismisses the calendar panel');
  await btn('今日行程').click();
  const beforeTheme=await p.locator('html').evaluate(el=>el.classList.contains('dark'));
  await btn(beforeTheme?'切換至暖紙白日間模式':'切換至深色專注考場模式').click();
  assert.equal(await panel.count(),0);
  assert.equal(await p.locator('html').evaluate(el=>el.classList.contains('dark')),!beforeTheme,'outside interaction still happens');
  await btn('今日行程').click();await btn('開啟日曆').click();
  await p.getByRole('heading',{name:'月曆',exact:true}).waitFor();
  assert.equal(await btn('日曆').getAttribute('aria-pressed'),'true');
  await btn('新增行程').click();
  await p.getByLabel('行程名稱',{exact:true}).fill('合成剛新增');
  await p.getByLabel('日期',{exact:true}).fill('2026-12-31');
  await btn('儲存行程').click();
  await btn('今日行程').click();
  await panel.getByText('合成剛新增',{exact:true}).waitFor();
  await btn('關閉快捷面板').click();
  await btn('番茄鐘').click();
  await btn('番茄鐘快捷欄').click();
  await btn('我的工作台').click();
  const timer=btn('快捷番茄鐘');
  await timer.click();
  await btn('開始快捷番茄鐘').click();
  await p.clock.runFor(2200);
  await timer.getByText(/24:5\d/).waitFor();
  const outsideWorkbench=p.getByRole('heading',{name:'我的工作台',exact:true});
  if(width<640)await outsideWorkbench.tap();else await outsideWorkbench.click();
  assert.equal(await btn('暫停快捷番茄鐘').count(),0,'outside dismisses the timer panel');
  await timer.getByText(/24:5\d/).waitFor();
  await timer.click();
  await btn('今日行程').click();
  await panel.waitFor();
  await timer.click();
  assert.equal(await panel.count(),0);
  await btn('暫停快捷番茄鐘').waitFor();
  await btn('學習工具').click();
  await timer.click();
  await btn('暫停快捷番茄鐘').click();
  await btn('繼續快捷番茄鐘').waitFor();
  await p.keyboard.press('Escape');
  assert.equal(await timer.evaluate(el=>el===document.activeElement),true);
  if(process.env.KDL_RAIL_SHOT&&width===390)await p.screenshot({path:process.env.KDL_RAIL_SHOT,fullPage:true,scale:'css'});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  console.log(`PASS quick rail ${wk?'WebKit':'Chromium'} ${width}: responsive rail, local reminders/new events, focus, opt-in timer, outside dismissal, switch panels and navigation continuity`);
  await p.close();
 }
}finally{await b.close();}
