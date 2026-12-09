import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-pdf-search.test';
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
  const heading=n=>p.getByRole('heading',{name:n,exact:true});
  const row=button('開啟PDF 頁面整理');
  await button('模組中心').click();
  const scenarios=[
   [' 合併ＰＤＦ ','合併 PDF'],['pdf抽頁','擷取頁面'],['PDF旋轉','旋轉頁面'],
   ['ＰＤＦ　刪頁','刪除頁面'],['PDF加頁碼','加頁碼'],['PDF 重排','重排頁面'],
  ];
  for(const [i,[query,label]] of scenarios.entries()){
   await search.fill(query);
   await row.waitFor();
   const desc=await row.getAttribute('aria-describedby');
   assert.equal(await p.locator('[id="'+desc+'"]').textContent(),'直接開啟：'+label);
   if(i%2){
    await search.dispatchEvent('keydown',{key:'Enter',code:'Enter',isComposing:true});
    assert.equal(await heading('模組中心').count(),1);
    await search.press('Enter');
   }else{
    if(i===4&&process.env.KDL_SEARCH_SHOT)await p.screenshot({path:process.env.KDL_SEARCH_SHOT,scale:'css',fullPage:true});
    if(width<640)await row.tap();else await row.click();
   }
   await heading('PDF 頁面整理').waitFor();
   assert.equal(await button(label).getAttribute('aria-pressed'),'true');
   assert.equal(await p.getByLabel(i===0?'選擇要合併的 PDF':'選擇 PDF',{exact:true}).evaluate(el=>el.multiple),i===0);
   assert.equal(await heading('PDF 頁面整理').evaluate(el=>el===document.activeElement),true);
   await button('返回模組中心').click();
   assert.equal(await search.inputValue(),query);
  }
  await search.fill('PDF');
  await button('開啟PDF 轉圖片').waitFor();
  assert.equal(await row.getAttribute('aria-describedby'),null);
  await search.press('Enter');
  await heading('模組中心').waitFor();
  await row.click();
  await heading('PDF 頁面整理').waitFor();
  assert.equal(await button('合併 PDF').getAttribute('aria-pressed'),'true');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  console.log(`PASS PDF direct search ${wk?'WebKit':'Chromium'} ${width}: six modes, IME, click/Enter, focus, general PDF unaffected, no network`);
  await p.close();
 }
} finally{await b.close();}
