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
  await button('找工具').click();
  await page.getByRole('heading',{name:'模組中心',exact:true}).waitFor();
  const categories=page.getByRole('navigation',{name:'模組分類',exact:true});
  const search=page.getByRole('searchbox',{name:'搜尋工具',exact:true});
  const openCategories=async()=>{
   if(width>=640)return;
   const toggle=page.getByRole('button',{name:/^按分類找$|^分類：/});
   if(await toggle.getAttribute('aria-expanded')==='false'){
    assert.equal(await categories.isVisible(),false);
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'),'true');
   }
  };
  await openCategories();
  const taskFilters=page.getByRole('group',{name:'按用途搜尋',exact:true});
  const openButtons=page.getByRole('button',{name:/^開啟/});
  await categories.getByRole('button',{name:/^學習與考試/}).click();
  await taskFilters.getByRole('button',{name:'算百分比',exact:true}).click();
  assert.equal(await search.inputValue(),'算百分比');
  assert.equal(await categories.getByRole('button',{name:/^全部工具/}).getAttribute('aria-pressed'),'true');
  assert.equal(await openButtons.count(),1);
  await search.dispatchEvent('keydown',{key:'Enter',code:'Enter',isComposing:true});
  assert.equal(await openButtons.count(),1);
  await search.press('Enter');
  await page.getByLabel('算式',{exact:true}).waitFor();
  await button('模組中心').click();
  for (const [task,tool] of [['匯入題庫','題庫練習室'],['摩斯轉文字','摩斯電碼'],['專注計時','番茄鐘']]) {
   await taskFilters.getByRole('button',{name:task,exact:true}).click();
   assert.equal(await openButtons.count(),1);
   assert.ok(await button('開啟'+tool).isVisible());
  }
  await button('清除搜尋').click();
  assert.equal(await search.evaluate(el=>el===document.activeElement),true);
  assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),20);
  await search.fill(' ＰＲＯＭＰＴ ');
  assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),1);
  await button('開啟題庫指令').click();await page.getByRole('heading',{name:/題庫指令產生器/}).waitFor();
  await button('模組中心').click();
  await openCategories();
  await categories.getByRole('button',{name:/^工程技術/}).click();
  assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),3);
  await search.fill('PDF');
  await page.getByRole('heading',{name:'找不到符合條件的工具',exact:true}).waitFor();
  await button('清除搜尋').click();
  await button('開啟基礎計算機').click();await page.getByLabel('算式',{exact:true}).waitFor();
  await button('模組中心').click();
  await openCategories();
  for (const category of ['通用效率']) {
   await search.fill('no-result');
   await categories.getByRole('button',{name:new RegExp('^'+category)}).click();
   await page.getByRole('heading',{name:'找不到符合條件的工具',exact:true}).waitFor();
   assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),0);
  }
  await button('查看全部工具').click();
  assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),20);
  await search.fill('<script>');await page.getByRole('heading',{name:'找不到符合條件的工具',exact:true}).waitFor();
  await button('查看全部工具').click();
  await search.fill('timer');await button('開啟番茄鐘').click();
  await page.getByRole('button',{name:/^開始/}).first().click();
  await button('模組中心').click();
  await search.fill('G17');await button('開啟番茄鐘').click();
  await page.getByRole('button',{name:/^暫停/}).first().waitFor();
  await button('模組中心').click();
  await search.focus();await page.keyboard.type('刷題');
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
