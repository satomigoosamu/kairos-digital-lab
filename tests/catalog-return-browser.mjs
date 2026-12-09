import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-catalog-return.test';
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
  const button=n=>p.getByRole('button',{name:n,exact:true});
  const search=p.getByRole('searchbox',{name:'搜尋工具',exact:true});
  const row=button('開啟PDF 頁面整理');
  const categories=p.getByRole('navigation',{name:'模組分類'});
  const back=button('返回模組中心');
  const selected=categories.getByRole('button',{name:/^文件與文書/});
  await button('模組中心').click();
  if(width<640)await button('按分類找').click();
  await selected.click();
  // Search stays in the chosen category; opening and going back restores that exact browse context.
  await search.fill('PDF 重排');
  await p.getByRole('heading',{name:'模組中心',exact:true}).waitFor();
  if(width<640)await row.tap();else await row.click();
  await button('重排頁面').waitFor();
  assert.equal(await button('重排頁面').getAttribute('aria-pressed'),'true');
  await back.click();
  await search.waitFor();
  assert.equal(await search.inputValue(),'PDF 重排','tool Back restores the search');
  assert.equal(await selected.getAttribute('aria-pressed'),'true','tool Back restores category');
  assert.equal(await categories.isVisible(),true,'tool Back restores disclosure');
  assert.equal(await row.evaluate(el=>el===document.activeElement),true,'focus returns to the result');
  if(process.env.KDL_RETURN_SHOT&&width===390)await p.screenshot({path:process.env.KDL_RETURN_SHOT,scale:'css',fullPage:true});
  await search.fill('圖片轉檔');await search.press('Enter');
  await p.getByRole('heading',{name:'圖片壓縮與縮尺寸',exact:true}).waitFor();
  await back.click();
  const image=button('開啟圖片壓縮與縮尺寸');
  assert.equal(await search.inputValue(),'圖片轉檔');
  assert.equal(await image.evaluate(el=>el===document.activeElement),true);
  await image.click();
  await button('模組中心').click();
  assert.equal(await search.inputValue(),'','explicit navigation starts a fresh visit');
  await search.fill('PDF 刪頁');
  await search.press('Enter');await back.click();
  assert.equal(await search.inputValue(),'PDF 刪頁');
  await p.reload();
  await search.waitFor();
  assert.equal(await search.inputValue(),'','search is not persisted');
  assert.ok(await p.evaluate(()=>![...Object.values(localStorage),...Object.values(sessionStorage)].some(value=>value.includes('PDF 刪頁')||value.includes('PDF 重排')||value.includes('圖片轉檔'))));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  console.log(`PASS catalog return ${wk?'WebKit':'Chromium'} ${width}: touch/click, Enter, query/filter/disclosure/focus, fresh navigation, reload, no content persistence`);
  await p.close();
 }
} finally{await b.close();}
