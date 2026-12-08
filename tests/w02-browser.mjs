import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({headless:true,...(process.env.BROWSER_EXE ? {executablePath:process.env.BROWSER_EXE} : {})});
try {
  for (const width of [320,390,1440]) {
    const page = await browser.newPage({viewport:{width,height:900}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
    const button=name=>page.getByRole('button',{name,exact:true});
    // Seed only invented projects, then verify workbench changes never remove them.
    await page.evaluate(async()=>{
      const {saveProject}=await import('/src/utils/storage.js');
      for (let i=1;i<=2;i++) await saveProject({id:`w02-${i}`,title:`Synthetic workbench ${i}`,createdAt:i,questions:[{id:'invented',question:'Invented shape?',options:['Box','Circle'],answerIndex:0}],config:{questionCount:1,passingScore:60,shuffle:false},wrongQuestionIds:[],wrongCounts:{}});
    });
    await page.reload();
    await button('我的工作台').click();
    await page.getByRole('heading',{name:'我的工作台',exact:true}).waitFor();
    await page.getByText('題庫 2/2',{exact:true}).waitFor();
    await button('調整常用工具').click();
    for (const checkbox of await page.getByRole('checkbox').all()) await checkbox.check();
    await button('完成調整').click();
    assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),17);
    for (const [label,selector] of [
      ['題庫練習室','study'],['摩斯電碼','morse'],['常用單位換算','legacy'],['個人化換算','converter'],
      ['基礎計算機','calculator'],['題庫指令','question-bank'],['番茄鐘','focus'],['文字整理與比對','text'],['記事本與日曆','organizer'],['文書工具','documents'],['單利與複利計算機','business'],['QR Code 產生器','qr'],['PDF 合併與拆分','pdf-pages'],['CSV 與 Excel 互轉','sheet-tools'],
    ]) {
      await button(`開啟${label}`).click();
      if (selector==='calculator') await page.getByLabel('算式',{exact:true}).waitFor();
      else if (selector==='converter') await page.getByRole('heading',{name:'工程單位換算',exact:true}).waitFor();
      else if (selector==='morse') await page.getByRole('heading',{name:'摩斯電碼',exact:true}).waitFor();
      else if (['organizer','documents','business','qr','pdf-pages','sheet-tools'].includes(selector)) await page.getByRole('heading',{name:label,exact:true}).waitFor();
      else if (selector==='text') await page.getByRole('heading',{name:'文字整理與比對',exact:true}).waitFor();
      else if (selector==='study') await button('校正題庫').waitFor();
      else if (selector!=='focus') assert.equal(await button(label).getAttribute('aria-pressed'),'true');
      if (selector==='focus') await page.getByRole('button',{name:/^開始/}).first().click();
      await button('我的工作台').click();
    }
    await button('開啟番茄鐘').click();
    await page.getByRole('button',{name:/^暫停/}).first().waitFor();
    await button('我的工作台').click();
    await button('調整常用工具').click();
    for (const checkbox of await page.getByRole('checkbox').all()) await checkbox.uncheck();
    await button('完成調整').click();
    await page.getByText('工作台尚未放入工具。',{exact:true}).waitFor();
    await page.reload();
    await page.getByRole('heading',{name:'我的工作台',exact:true}).waitFor();
    await page.getByText('工作台尚未放入工具。',{exact:true}).waitFor();
    assert.equal(await page.evaluate(async()=>(await (await import('/src/utils/storage.js')).getAllProjects()).length),2);
    // Keyboard-accessible re-selection and explicit storage-failure feedback.
    await button('選擇常用工具').click();
    const study=page.getByRole('checkbox',{name:'題庫練習室',exact:true});
    await study.focus();await page.keyboard.press('Space');assert.equal(await study.isChecked(),true);
    await page.evaluate(()=>{const original=Storage.prototype.setItem;window.restoreW02Storage=()=>{Storage.prototype.setItem=original;};Storage.prototype.setItem=function(key,value){if(key==='kairos_workbench_v1')throw new Error('Synthetic quota');return original.call(this,key,value);};});
    await page.getByRole('checkbox',{name:'基礎計算機',exact:true}).check();
    await page.getByText(/無法儲存工作台設定；目前調整僅保留在本頁/).waitFor();
    await page.evaluate(()=>window.restoreW02Storage());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.evaluate(()=>localStorage.setItem('kairos_workbench_v1','{invalid'));
    await page.reload();
    await page.getByText(/無法讀取工作台設定，暫用預設/).waitFor();
    assert.equal(await page.evaluate(()=>localStorage.getItem('kairos_workbench_v1')),'{invalid');
    assert.deepEqual(errors,[]);
    console.log(`PASS W02 ${width}px: seventeen pinned entries, pins, empty/reload, keyboard, quota/corrupt data, two projects retained, focus keeps running`);
    await page.close();
  }
} finally { await browser.close(); }
