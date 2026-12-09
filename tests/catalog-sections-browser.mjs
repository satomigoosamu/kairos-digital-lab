import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-catalog-sections.test';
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
  const head=n=>p.getByRole('heading',{name:n,exact:true});
  const tools=p.getByRole('button',{name:/^開啟/});
  const search=p.getByRole('searchbox',{name:'搜尋工具',exact:true});
  await btn('模組中心').click();
  await head('模組中心').waitFor();
  assert.equal(await tools.count(),0,'initial catalog does not show a flat tool list');
  const nav=p.getByRole('navigation',{name:'模組分類',exact:true});
  const sections=[['行政作業',9,'開啟PDF 轉圖片'],['學習與考試',2,'開啟題庫練習室'],['商業工具',5,'開啟QR Code 產生器'],['工程技術',3,'開啟基礎計算機'],['AI 生產力',1,'開啟題庫指令'],['通用效率',1,'開啟番茄鐘'],['命理與占卜',1,'開啟免費塔羅']];
  assert.equal(await nav.getByRole('button').count(),sections.length);
  if(process.env.KDL_CATEGORY_SHOT&&width===390)await p.screenshot({path:process.env.KDL_CATEGORY_SHOT,scale:'css',fullPage:true});
  for(const [name,count,example] of sections){
   const card=nav.getByRole('button',{name,exact:true});
   if(width<640)await card.tap();else await card.press('Enter');
   await head(name).waitFor();
   assert.equal(await head(name).evaluate(el=>el===document.activeElement),true);
   assert.equal(await tools.count(),count);
   assert.ok(await btn(example).isVisible());
   assert.equal(await nav.count(),0);
   if(name==='行政作業'){
    for(const tool of ['開啟文書工具','開啟CSV 與 Excel 互轉','開啟記事本與日曆','開啟PDF 頁面整理','開啟PDF 壓縮','開啟圖片轉 PDF']){
     assert.ok(await btn(tool).isVisible());
    }
    assert.equal(await btn('開啟QR Code 產生器').count(),0);
    if(process.env.KDL_OFFICE_SHOT&&width===390)await p.screenshot({path:process.env.KDL_OFFICE_SHOT,scale:'css',fullPage:true});
   }
   await btn('返回所有分類').click();
   assert.equal(await card.evaluate(el=>el===document.activeElement),true);
   assert.equal(await tools.count(),0);
  }
  await nav.getByRole('button',{name:'商業工具',exact:true}).click();
  await search.fill('PDF 刪頁');
  await head('找不到符合條件的工具').waitFor();
  await btn('搜尋全部工具').click();
  assert.equal(await search.inputValue(),'PDF 刪頁');
  await search.press('Enter');
  await head('PDF 頁面整理').waitFor();
  assert.equal(await btn('刪除頁面').getAttribute('aria-pressed'),'true');
  await btn('返回模組中心').click();
  assert.equal(await search.inputValue(),'PDF 刪頁');
  assert.equal(await btn('開啟PDF 頁面整理').evaluate(el=>el===document.activeElement),true);
  await btn('清除搜尋').click();
  await nav.waitFor();
  assert.equal(await tools.count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  console.log(`PASS catalog sections ${wk?'WebKit':'Chromium'} ${width}: seven categories, all 22 tools, scoped/global search, PDF direct mode and focus`);
  await p.close();
 }
}finally{await b.close();}
