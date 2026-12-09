import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-calendar-today.test';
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
  const today='2027-01-01', tomorrow='2027-01-02', older='2026-12-31';
  const data={version:1,notes:[],events:[[today,'合成當日行程'],[tomorrow,'合成隔日行程'],[older,'合成跨月行程']].map(([day,title],i)=>({id:String(i+1).padStart(32,'0'),day,title,time:'09:00',reminder:'none',detail:''}))};
  const raw=JSON.stringify(data);
  await p.clock.setFixedTime('2026-12-31T16:15:00Z');
  await p.addInitScript(raw=>localStorage.setItem('kdl.organizer.v1',raw),raw);
  await p.goto(origin);
  const btn=n=>p.getByRole('button',{name:n,exact:true});
  const h=n=>p.getByRole('heading',{name:n,exact:true});
  const date=d=>p.getByRole('button',{name:new RegExp('^'+d+'，')});
  await btn('模組中心').click();
  await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('日曆');
  await btn('開啟記事本與日曆').click();
  await btn('日曆').click();
  const jump=btn('今天');
  const dark=width===390;
  if(await p.locator('html').evaluate(el=>el.classList.contains('dark'))!==dark){
   await btn(dark?'切換至深色專注考場模式':'切換至暖紙白日間模式').click();
  }
  const formTitle=p.getByLabel('行程名稱',{exact:true});
  const agendaDate=p.getByLabel('依日期篩選',{exact:true});
  assert.equal(await formTitle.isVisible(),false,'the form begins collapsed');
  assert.ok((await h('月曆').boundingBox()).y < (await agendaDate.boundingBox()).y);
  await btn('新增行程').click();
  assert.equal(await formTitle.evaluate(el=>el===document.activeElement),true);
  const reminder=p.getByLabel('提醒',{exact:true});
  const style=await reminder.evaluate(el=>{const c=getComputedStyle(el);return [c.appearance,c.color,c.backgroundColor,c.colorScheme];});
  assert.deepEqual(style,dark?['none','rgb(244, 244, 245)','rgb(18, 18, 20)','dark']:['none','rgb(24, 24, 27)','rgb(250, 249, 246)','light']);
  for(const input of [p.getByLabel('日期',{exact:true}),p.getByLabel('時間',{exact:true}),agendaDate]){
   const fit=await input.evaluate(el=>{
    const r=el.getBoundingClientRect(), panel=el.closest('form,section').getBoundingClientRect();
    const style=getComputedStyle(el);
    return r.left>=panel.left&&r.right<=panel.right&&r.right<=innerWidth&&style.appearance==='none'&&style.boxSizing==='border-box'&&style.minWidth==='0px';
   });
   assert.equal(fit,true,'native date/time needs to stay within its card');
  }
  if(process.env.KDL_CALENDAR_FORM_SHOT&&width===390)await p.screenshot({path:process.env.KDL_CALENDAR_FORM_SHOT,fullPage:true,scale:'css'});
  await btn('收起表單').click();
  assert.equal(await formTitle.isVisible(),false);
  assert.equal(await jump.count(),1,'calendar offers a Today shortcut');
  assert.equal(await date(today).getAttribute('aria-current'),'date');
  await btn('上個月').click();
  await date(older).waitFor();
  assert.equal(await date(older).getAttribute('aria-current'),null);
  await date(older).click();
  await h('合成跨月行程').waitFor();
  await jump.press('Enter');
  await date(today).waitFor();
  assert.equal(await date(today).getAttribute('aria-pressed'),'true');
  assert.equal(await p.getByLabel('依日期篩選',{exact:true}).inputValue(),today);
  assert.equal(await h('行程列表').evaluate(el=>el===document.activeElement),true);
  assert.equal(await h('合成隔日行程').count(),0);
  assert.equal(await h('合成跨月行程').count(),0);
  await h('合成當日行程').waitFor();
  await p.getByText('今天有 1 個行程',{exact:true}).waitFor();
  if(process.env.KDL_TODAY_SHOT&&width===390)await p.screenshot({path:process.env.KDL_TODAY_SHOT,fullPage:true,scale:'css'});
  await p.clock.setFixedTime('2027-01-01T16:15:00Z');
  await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  assert.equal(await date(tomorrow).getAttribute('aria-current'),'date');
  assert.equal(await date(today).getAttribute('aria-current'),null);
  assert.equal(await date(today).getAttribute('aria-pressed'),'true','day selection does not jump at local midnight');
  if(width<640)await jump.tap();else await jump.click();
  await h('合成隔日行程').waitFor();
  assert.equal(await h('合成當日行程').count(),0);
  await p.clock.setFixedTime('2027-01-02T16:15:00Z');
  await jump.click();
  await p.getByText('今天沒有行程。',{exact:true}).waitFor();
  await btn('查看所有日期').click();
  await h('合成當日行程').waitFor();
  await h('合成隔日行程').waitFor();
  await h('合成跨月行程').waitFor();
  assert.equal(await p.evaluate(()=>localStorage.getItem('kdl.organizer.v1')),raw);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  console.log(`PASS calendar today ${wk?'WebKit':'Chromium'} ${width}: Taipei midnight, cross-year jump, focus, current marker, empty, all dates and no event writes`);
  await p.close();
 }
} finally{await b.close();}
