import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-organizer-search.test';
const csp=(await readFile(resolve(dir,'_headers'),'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
const b=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try{
 for(const width of wk?[390]:[320,390,1440]){
  const p=await b.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:800},colorScheme:width===390?'dark':'light',hasTouch:width<640});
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
  await p.goto(origin);
  const btn=n=>p.getByRole('button',{name:n,exact:true});
  const h=n=>p.getByRole('heading',{name:n,exact:true});
  const workspace=async()=>{await btn('模組中心').click();await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('備忘錄');await btn('開啟記事本與日曆').click();await h('我的記事').waitFor();};
  await workspace();
  const search=p.getByRole('searchbox',{name:'搜尋記事',exact:true});
  const title=p.getByLabel('記事標題',{exact:true}),body=p.getByLabel('內容',{exact:true});
  assert.equal(await search.count(),0);
  await p.getByText('還沒有記事。',{exact:true}).waitFor();
  const notes=[['調整ＰＤＦ','保留透明\n<草稿>'],['日曆','排驗收，處理 PDF'],['工作記錄','保留透明']];
  for(const [t,b] of notes){
   await title.fill(t);await body.fill(b);await btn('儲存記事').click();await h(t).waitFor();
  }
  const beforeSearch=await search.boundingBox(),beforeTitle=await title.boundingBox();
  assert.ok(beforeSearch.y<beforeTitle.y,'search appears before the editor');
  const stored=await p.evaluate(()=>localStorage.getItem('kdl.organizer.v1'));
  await search.fill('PDF　透明');await h(notes[0][0]).waitFor();
  assert.equal(await h(notes[1][0]).count(),0);
  assert.equal(await h(notes[2][0]).count(),0);
  await p.getByText('找到 1 則記事',{exact:true}).waitFor();
  assert.ok((await search.boundingBox()).width>=140);
  if(process.env.KDL_NOTE_SHOT&&width===390)await p.screenshot({path:process.env.KDL_NOTE_SHOT,fullPage:true,scale:'css'});
  assert.equal(await p.evaluate(()=>localStorage.getItem('kdl.organizer.v1')),stored);
  assert.deepEqual(await p.evaluate(()=>Object.values(sessionStorage).filter(s=>s.includes('PDF　透明'))),[]);
  await search.fill('不存在的關鍵字');await p.getByText('找不到符合的記事。',{exact:true}).waitFor();
  assert.equal(await p.getByText('還沒有記事。',{exact:true}).count(),0);
  await btn('清除搜尋').click();assert.equal(await search.evaluate(el=>el===document.activeElement),true);
  for(const [t] of notes)await h(t).waitFor();
  await search.fill('草稿');await h(notes[0][0]).waitFor();
  await btn('編輯 調整ＰＤＦ').click();
  await body.fill('確認已完成');await btn('儲存記事').click();
  await p.getByText('已儲存。清除搜尋可看到這則記事。',{exact:true}).waitFor();
  await p.getByText('找不到符合的記事。',{exact:true}).waitFor();
  await btn('日曆').click();assert.equal(await search.count(),0);
  await btn('記事本').click();assert.equal(await search.inputValue(),'草稿');
  await p.reload();await workspace();
  assert.equal(await search.inputValue(),'');
  await p.getByText('確認已完成',{exact:true}).waitFor();
  assert.equal(await btn('新增記事').getAttribute('aria-expanded'),'false');
  assert.equal(await title.isVisible(),false);
  await btn('新增記事').press('Enter');
  await title.waitFor();
  assert.equal(await title.evaluate(el=>el===document.activeElement),true);
  await title.fill('未儲存草稿');
  await body.fill('先保留');
  await btn('收起表單').click();
  assert.equal(await title.isVisible(),false);
  assert.equal(await btn('繼續草稿').getAttribute('aria-expanded'),'false');
  await btn('繼續草稿').click();
  assert.equal(await title.inputValue(),'未儲存草稿');
  assert.equal(await body.inputValue(),'先保留');
  await btn('收起表單').click();
  await btn('編輯 調整ＰＤＦ').click();
  await title.waitFor();
  assert.equal(await title.evaluate(el=>el===document.activeElement),true);
  assert.equal(await title.inputValue(),'調整ＰＤＦ');
  assert.equal(await body.inputValue(),'確認已完成');
  assert.equal(await h('未儲存草稿').count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  console.log(`PASS notes search ${wk?'WebKit':'Chromium'} ${width}: title/body, fullwidth, empty/clear/focus, editing out of filter, calendar, reload and no data writes by search`);
  await p.close();
 }
} finally{await b.close();}
