import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-agenda-groups.test';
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
  await p.clock.setFixedTime('2026-12-30T16:15:00Z');
  const day='2026-12-31', other='2026-12-30', next='2027-01-02';
  const rows=[[day,'晚間記事','18:15'],[next,'合成跨年行程','09:00'],[day,'早上記事','08:00'],[other,'前一天記事','20:00'],[day,'另一筆同時記事','08:00']];
  const raw=JSON.stringify({version:1,notes:[],events:rows.map(([day,title,time],i)=>({id:String(i+1).padStart(32,'0'),day,title,time,reminder:i===0?'hour':'none',detail:i===2?'合成不換行測試'+ '字'.repeat(180):''}))});
  await p.addInitScript(raw=>localStorage.setItem('kdl.organizer.v1',raw),raw);
  await p.goto(origin);
  const btn=n=>p.getByRole('button',{name:n,exact:true});
  const agenda=p.getByRole('region',{name:'行程列表',exact:true});
  await btn('模組中心').click();await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('日曆');
  await btn('開啟記事本與日曆').click();await btn('日曆').click();
  await agenda.getByRole('heading',{name:'晚間記事',exact:true}).waitFor();
  const dates=agenda.locator('h3 time');
  assert.deepEqual(await dates.evaluateAll(items=>items.map(i=>i.dateTime)),[other,day],'each day has one heading, in date order');
  const group=agenda.getByRole('list',{name:/12 月 31 日/});
  assert.deepEqual(await group.getByRole('heading',{level:4}).allTextContents(),['早上記事','另一筆同時記事','晚間記事']);
  assert.deepEqual(await group.locator('time').evaluateAll(items=>items.map(i=>[i.dateTime,i.textContent])),[[day+'T08:00','08:00'],[day+'T08:00','08:00'],[day+'T18:15','18:15']]);
  await group.getByText('1 小時前',{exact:true}).waitFor();
  const select=p.getByRole('button',{name:new RegExp('^'+day+'，')});
  if(width<640)await select.tap();else await select.click();
  assert.equal(await dates.count(),1);
  await btn('查看所有日期').click();
  assert.deepEqual(await dates.evaluateAll(items=>items.map(i=>i.dateTime)),[other,day,next]);
  await agenda.getByRole('heading',{name:/2027 年 1 月 2 日/}).waitFor();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(process.env.KDL_GROUPS_SHOT&&width===390)await p.screenshot({path:process.env.KDL_GROUPS_SHOT,fullPage:true,scale:'css'});
  assert.equal(await p.evaluate(()=>localStorage.getItem('kdl.organizer.v1')),raw);
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  console.log(`PASS grouped agenda ${wk?'WebKit':'Chromium'} ${width}: unique ordered headings, stable time order, reminder, day/month/all, long content, no writes or upload`);
  await p.close();
 }
}finally{await b.close();}
