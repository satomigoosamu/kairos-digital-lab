import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try{
 for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:840}}), errors=[], transmissions=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{ const body=r.postData(); if(body || r.url().includes('marker-KDL'))transmissions.push(r.method()); });
  await page.addInitScript(()=>{
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{if(window.rejectCopy)throw Error('Clipboard unavailable');window.manualCopy=value;}}});
  });
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:5173');
  const button=name=>page.getByRole('button',{name,exact:true});
  await button('模組中心').click();
  await page.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('文字比對');
  await button('開啟文字整理與比對').click();
  const title=page.getByRole('heading',{name:'文字整理與比對',exact:true});await title.waitFor();
  assert.equal(await title.evaluate(e=>e===document.activeElement),true);
  const original=page.getByLabel('原文',{exact:true}), result=page.getByLabel('整理後',{exact:true});
  const example='  marker-KDL 臺灣  \n\n第二行\t';
  await original.fill(example);
  await page.getByRole('checkbox',{name:'刪除空行',exact:true}).check();
  await button('查看整理結果').click();
  assert.equal(await result.inputValue(),'  marker-KDL 臺灣\n第二行');
  assert.equal(await original.inputValue(),example);
  await page.getByText(/^刪除 \d+ 行，新增 \d+ 行$/).waitFor();
  await button('複製結果').click();
  await page.getByText('已複製。',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.manualCopy),'  marker-KDL 臺灣\n第二行');
  await page.evaluate(()=>window.rejectCopy=true);
  await button('複製結果').click();
  await page.getByText(/^無法自動複製/).waitFor();
  assert.equal(await result.evaluate(e=>e===document.activeElement),true);
  await original.fill('新輸入');
  assert.equal(await result.count(),0);
  await button('比對兩段文字').click();
  const next=page.getByLabel('新版文字',{exact:true});
  await original.fill('保留\n<b>原內容</b>\n結尾');
  await next.fill('保留\n<b>新版</b>\n結尾\n加一行');
  await button('開始比對').click();
  await page.getByText('刪除 1 行，新增 2 行',{exact:true}).waitFor();
  assert.equal(await page.getByText('<b>新版</b>',{exact:true}).count(),1);
  assert.equal(await page.locator('b').filter({hasText:'新版'}).count(),0);
  await next.fill('a\n'.repeat(400));
  await button('開始比對').click();
  await page.getByRole('alert').getByText(/最多 400 行/).waitFor();
  await next.fill('x'.repeat(20001));
  await page.getByRole('alert').getByText(/未套用/).waitFor();
  assert.ok(await button('開始比對').isDisabled());
  await button('清除輸入').click();
  assert.equal(await original.inputValue(),'');
  assert.equal(await next.inputValue(),'');
  await next.fill('marker-KDL temporary');
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('marker-KDL')),false);
  assert.deepEqual(transmissions,[]);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await button('返回模組中心').click();
  await button('開啟文字整理與比對').click();
  await title.waitFor();
  assert.equal(await original.inputValue(),'');
  await page.reload();
  await page.getByRole('heading',{name:'模組中心',exact:true}).waitFor();
  assert.equal(await original.count(),0);
  assert.deepEqual(errors,[]);assert.deepEqual(transmissions,[]);
  console.log('PASS KDL-TEXT '+width+'px: trim, literal CJK/HTML-like text, line comparisons, copy fallback, caps, stale invalidation, navigation and no text storage/network');
  await page.close();
 }
}finally{await browser.close();}
