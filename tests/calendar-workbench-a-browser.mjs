import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';

const wk=process.env.KDL_WEBKIT==='1';
const dir=process.env.KDL_STATIC_DIR||'dist';
const origin='https://kdl-calendar-a.test';
const csp=(await readFile(resolve(dir,'_headers'),'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
const browser=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try{
 for(const width of wk?[390]:[320,390,1440]){
  const p=await browser.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:800},colorScheme:width===390?'dark':'light',hasTouch:width<640,timezoneId:'Asia/Taipei'});
  const errors=[],external=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin==='https://fonts.googleapis.com'&&u.pathname==='/css2'&&req.method()==='GET')return route.fulfill({status:200,contentType:'text/css',body:''});
   if(u.origin!==origin||req.method()!=='GET'||req.postData()){external.push(u.origin);return route.abort();}
   const file=u.pathname==='/'?'/index.html':u.pathname;
   if(!/^\/(?:index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(file))return route.fulfill({status:404});
   return route.fulfill({path:resolve(dir,'.'+file),headers:file==='/index.html'?{'content-security-policy':csp}:{}});
  });
  const key='kdl.organizer.v1', today='2026-12-09', tomorrow='2026-12-10';
  const raw=JSON.stringify({
   version:1,notes:[{id:'0'.repeat(32),title:'合成記事',body:'原文'}],
   events:[[today,'第二個任務','13:00'],[today,'第一個任務','09:00'],[tomorrow,'明天任務','15:00']]
    .map(([day,title,time],i)=>({id:String(i+1).padStart(32,'0'),day,title,time,reminder:'none',detail:''}))
  });
  await p.clock.setFixedTime('2026-12-09T03:00:00Z');
  await p.addInitScript(([key,text])=>localStorage.setItem(key,text),[key,raw]);
  await p.goto(origin);
  const btn=name=>p.getByRole('button',{name,exact:true});
  await btn('今日行程').click();
  await btn('開啟日曆').click();
  const month=p.getByRole('region',{name:'月曆',exact:true});
  const agenda=p.getByRole('region',{name:'行程列表',exact:true});
  const current=month.getByRole('button',{name:today+'，2 個行程',exact:true});
  const following=month.getByRole('button',{name:tomorrow+'，1 個行程',exact:true});
  await current.waitFor();
  assert.equal(await current.getAttribute('aria-current'),'date');
  assert.equal(await current.getAttribute('aria-pressed'),'true');
  assert.deepEqual(await agenda.getByRole('heading',{level:4}).allTextContents(),['第一個任務','第二個任務']);
  const [m,a,d]=await Promise.all([month.boundingBox(),agenda.boundingBox(),current.boundingBox()]);
  assert.ok(d.width>=24&&d.height>=44,'day target remains usable at narrow widths');
  if(width===1440){
   assert.ok(m.x+m.width<a.x&&m.width>a.width*1.6,'prominent two-column month and detail');
   assert.equal(await current.getByText('第一個任務',{exact:true}).isVisible(),true);
  }else{
   assert.ok(m.y+m.height<a.y,'mobile month sits above agenda');
   assert.equal(await current.getByText('第一個任務',{exact:true}).isVisible(),false);
  }
  await following.press('Enter');
  assert.equal(await following.getAttribute('aria-pressed'),'true');
  assert.equal(await current.getAttribute('aria-current'),'date','current date stays distinct from selected date');
  assert.equal(await current.getAttribute('aria-pressed'),'false');
  assert.deepEqual(await agenda.getByRole('heading',{level:4}).allTextContents(),['明天任務']);
  assert.equal(await p.getByLabel('依日期篩選',{exact:true}).inputValue(),tomorrow);
  await btn('查看當月').click();
  assert.equal(await agenda.getByRole('heading',{level:4}).count(),3);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),raw);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(`PASS Calendar A ${wk?'WebKit':'Chromium'} ${width}: month prominence, concise cells, keyboard day selection, distinct today, agenda + view filter, no storage mutation`);
  await p.close();
 }
}finally{await browser.close();}
