import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try {
 for (const width of [320,390,1440]) {
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:5173');
  const button=name=>page.getByRole('button',{name,exact:true});
  await button('我的工作台').click();
  await button('瀏覽模組中心').click();
  await page.getByRole('heading',{name:'模組中心',exact:true}).waitFor();
  const categories=page.getByRole('navigation',{name:'模組分類',exact:true});
  const search=page.getByRole('searchbox',{name:'搜尋工具',exact:true});
  assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),7);
  await search.fill(' ＰＲＯＭＰＴ ');
  assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),2);
  await button('開啟Prompt 範本').click();await page.locator('.g20').waitFor();
  await button('模組中心').click();
  await categories.getByRole('button',{name:/^工程技術/}).click();
  assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),3);
  await search.fill('PDF');
  await page.getByRole('heading',{name:'找不到符合條件的工具',exact:true}).waitFor();
  await button('清除搜尋').click();
  await button('開啟基礎計算機').click();await page.getByLabel('算式',{exact:true}).waitFor();
  await button('模組中心').click();
  for (const category of ['行政管理','文件與文書']) {
   await categories.getByRole('button',{name:new RegExp('^'+category)}).click();
   await page.getByRole('heading',{name:'此分類尚無可用工具',exact:true}).waitFor();
   assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),0);
  }
  await button('查看全部工具').click();
  assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),7);
  await search.fill('<script>');await page.getByRole('heading',{name:'找不到符合條件的工具',exact:true}).waitFor();
  await button('查看全部工具').click();
  await search.fill('timer');await button('開啟番茄鐘').click();
  await page.getByRole('button',{name:/^開始/}).first().click();
  await button('模組中心').click();
  await search.fill('G17');await button('開啟番茄鐘').click();
  await page.getByRole('button',{name:/^暫停/}).first().waitFor();
  await button('模組中心').click();
  await search.focus();await page.keyboard.type('PDF');
  assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),1);
  await page.reload();await page.getByRole('heading',{name:'模組中心',exact:true}).waitFor();
  assert.equal(await search.inputValue(),'');
  assert.equal(await page.evaluate(()=>localStorage.getItem('kairos_workbench_v1')),null);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole('button',{name:/切換至暖紙白/}).click();
  await page.waitForFunction(()=>!document.documentElement.classList.contains('dark') && getComputedStyle(document.querySelector('#root > div')).backgroundColor==='rgb(250, 249, 246)');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(width===1440) await page.screenshot({path:'test-artifacts/w03-catalog-light.png',fullPage:true});
  assert.deepEqual(errors,[]);
  console.log(`PASS W03 ${width}px: catalog, six categories, keyword/full-width search, clear/empty, direct tools, focus timer, reload, keyboard, themes, no preference writes`);
  await page.close();
 }
} finally {await browser.close();}
