import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-calendar-draft.test';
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
  await p.clock.setFixedTime('2026-12-31T16:15:00Z');
  await p.goto(origin);
  const btn=n=>p.getByRole('button',{name:n,exact:true});
  const h=n=>p.getByRole('heading',{name:n,exact:true});
  const pick=d=>p.getByRole('button',{name:new RegExp('^'+d+'，')});
  const day=p.getByLabel('日期',{exact:true}), time=p.getByLabel('時間',{exact:true});
  const filter=p.getByLabel('依日期篩選',{exact:true}), title=p.getByLabel('行程名稱',{exact:true});
  const selected='2026-12-28', edited='2027-02-03', other='2027-01-09';
  await btn('模組中心').click();
  await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('日曆');
  await btn('開啟記事本與日曆').click();await btn('日曆').click();
  await btn('上個月').click();await pick(selected).click();
  await btn('新增行程').click();
  assert.equal(await day.inputValue(),selected,'new event picks up an explicitly selected date');
  await day.fill(edited);await time.fill('13:55');
  await btn('收起表單').click();
  await filter.fill(other);
  assert.equal(await pick(other).getAttribute('aria-pressed'),'true','typed date synchronizes month');
  await btn('繼續草稿').click();
  assert.equal(await day.inputValue(),edited);
  assert.equal(await time.inputValue(),'13:55');
  assert.equal(await title.evaluate(el=>el===document.activeElement),true);
  assert.equal(await p.evaluate(()=>localStorage.getItem('kdl.organizer.v1')),null,'selection and open draft do not save data');
  await title.fill('合成日期行程');await btn('儲存行程').click();
  await h('合成日期行程').waitFor();
  assert.equal(await day.inputValue(),edited,'repeat events can use the same day');
  assert.equal(await filter.inputValue(),edited);
  assert.equal(await pick(edited).getAttribute('aria-pressed'),'true');
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('kdl.organizer.v1')).events.map(({day,time})=>[day,time])),[[edited,'13:55']]);
  await btn('收起表單').click();await btn('查看所有日期').click();
  await btn('新增行程').click();
  assert.equal(await day.inputValue(),'2027-01-01','fresh event without selection uses local today');
  assert.equal(await time.inputValue(),'09:00');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  console.log(`PASS calendar draft ${wk?'WebKit':'Chromium'} ${width}: selected local day, manual draft retention, month sync, repeat and explicit save only`);
  await p.close();
 }
}finally{ await b.close(); }
