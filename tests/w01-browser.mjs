import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless:true, ...(process.env.BROWSER_EXE ? { executablePath: process.env.BROWSER_EXE } : {}) });
try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
    const button = name => page.getByRole('button', { name, exact: true });
    const darkMark=page.locator('header img[src="/brand/kdl-mark-dark.svg"]');
    const lightMark=page.locator('header img[src="/brand/kdl-mark-light.svg"]');
    assert.equal(await darkMark.isVisible(),true);
    assert.equal(await lightMark.isVisible(),false);
    assert.equal(await darkMark.getAttribute('alt'),'');
    await darkMark.evaluate(e=>e.decode());
    assert.equal(await darkMark.evaluate(e=>e.complete&&e.naturalWidth>0),true);
    assert.equal(await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href'),'/brand/kdl-mark-dark.svg');
    assert.equal(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href'),'/brand/kdl-touch-180.png');
    const checkWidth = async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    };

    const navigation = page.getByRole('navigation', {name:'工具分類',exact:true});
    const navItems = navigation.getByRole('button');
    assert.equal(await navItems.count(),6);
    for (const label of ['我的工作台','模組中心','學習工具','工程工具','AI 工具','番茄鐘']) {
      assert.equal(await navigation.getByRole('button',{name:label,exact:true}).isVisible(),true);
    }
    if(width<640){
      const geometry=await navItems.evaluateAll(items=>items.map(el=>{const r=el.getBoundingClientRect();return {y:r.top,h:r.height,fits:el.scrollWidth<=el.clientWidth+1};}));
      assert.equal(new Set(geometry.map(x=>x.y)).size,2);
      assert.ok(geometry.every(x=>x.h>=44&&x.fits));
      assert.equal(await page.getByText('WORKSPACE',{exact:true}).isVisible(),false);
    }else{
      assert.equal(await page.getByText('WORKSPACE',{exact:true}).isVisible(),true);
    }
    await navigation.getByRole('button',{name:'模組中心',exact:true}).focus();
    await page.keyboard.press('Enter');
    assert.equal(await navigation.getByRole('button',{name:'模組中心',exact:true}).getAttribute('aria-pressed'),'true');
    await button('學習工具').click();
    await checkWidth();
    await button('使用說明與 FAQ').click();
    await page.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    assert.equal(await button('使用說明與 FAQ').evaluate(el => el === document.activeElement), true);

    await button('番茄鐘').click();
    await page.getByRole('button', { name: /^開始/ }).first().click();
    await button('學習工具').click();
    await button('番茄鐘').click();
    await page.getByRole('button', { name: /^暫停/ }).first().waitFor();
    await checkWidth();

    await button('工程工具').click();
    await page.getByRole('heading', {name:'工程常用單位雙向換算（輸入任一格即時同步）',exact:true}).waitFor();
    await button('個人化換算').click();
    await page.getByRole('heading', { name: '工程單位換算' }).waitFor();
    await checkWidth();
    await button('基礎計算機').click();
    await page.getByLabel('算式').fill('0.1+0.2');
    await button('計算').click();
    assert.equal(await page.locator('output').innerText(), '0.3');
    await page.getByLabel('算式').fill('1/0');
    await page.getByLabel('算式').press('Enter');
    assert.equal(await page.locator('output').innerText(), '不可除以零');
    await checkWidth();

    await button('AI 工具').click();
    await page.getByRole('heading',{name:/題庫指令產生器/}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Prompt 範本',exact:true}).count(),0);
    assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('dark')),true);
    await page.getByRole('button', { name: /切換至暖紙白/ }).click();
    assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('dark')),false);
    assert.equal(await lightMark.isVisible(),true);
    assert.equal(await darkMark.isVisible(),false);
    assert.equal(await lightMark.getAttribute('alt'),'');
    await checkWidth();
    // Existing G18 settings survive remount and refresh without a migration.
    await page.evaluate(() => localStorage.setItem('kairos.g18.converter.v1', JSON.stringify({version:1,pinned:['temperature'],shortcuts:[],history:[],precision:6})));
    await button('工程工具').click();
    await button('個人化換算').click();
    assert.equal(await page.getByLabel('顯示小數位上限').inputValue(), '6');
    await page.reload();
    await button('個人化換算').click();
    assert.equal(await page.getByLabel('顯示小數位上限').inputValue(), '6');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('kairos.g18.converter.v1')).pinned[0]), 'temperature');
    assert.deepEqual(errors, []);
    console.log(`Module entry points, keyboard, calculation, theme and layout: ${width}px OK`);
    await page.close();
  }
} finally {
  await browser.close();
}
