import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, devices, webkit } from 'playwright';

const wk = process.env.KDL_WEBKIT === '1';
const staticDir = process.env.KDL_STATIC_DIR || 'dist';
const browser = await (wk ? webkit : chromium).launch({
  headless: true,
  ...(!wk && process.env.BROWSER_EXE ? { executablePath: process.env.BROWSER_EXE } : {}),
});
try {
  for (const width of wk ? [390] : [320, 390, 1440]) {
    const page = await browser.newPage({
      ...(wk ? devices['iPhone 13'] : {}), viewport: { width, height: 800 },
      colorScheme: width === 390 ? 'dark' : 'light', acceptDownloads: true,
    });
    const errors = [], sent = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('request', request => {
      if (request.method() !== 'GET' || request.postData() || request.url().includes('organizer-canary')) sent.push(request.url());
    });
    if (wk) {
      const csp = (await readFile(staticDir + '/_headers', 'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
      await page.route('https://kdl.test/**', route => {
        const pathname = new URL(route.request().url()).pathname;
        if (pathname === '/') return route.fulfill({ path: staticDir + '/index.html', headers: { 'content-security-policy': csp } });
        if (/^\/(?:assets|brand)\/[\w.-]+$/.test(pathname)) return route.fulfill({ path: staticDir + pathname });
        return route.fulfill({ status: 404 });
      });
    }
    await page.goto(wk ? 'https://kdl.test/' : process.env.BASE_URL || 'http://127.0.0.1:5173');
    const btn = name => page.getByRole('button', { name, exact: true });
    const heading = name => page.getByRole('heading', { name, exact: true });
    const label = name => page.getByLabel(name, { exact: true });
    const id = 'organizer-canary';
    const active = locator => locator.evaluate(el => el === document.activeElement);
    const status = msg => page.getByRole('status').filter({ hasText: msg }).waitFor();

    async function openOrganizer() {
      await btn('模組中心').click();
      await page.getByRole('searchbox', { name: '搜尋工具', exact: true }).fill('記事本');
      await btn('開啟記事本與日曆').click();
      await heading('記事本與日曆').waitFor();
    }
    async function deleteWithKeyboard(name, listHeading) {
      const trigger = btn('刪除 ' + name), cancel = btn('取消'), confirm = btn('確認刪除');
      await trigger.focus();
      await page.keyboard.press('Enter');
      assert.equal(await active(cancel), true, 'opening confirmation must focus Cancel');
      await page.keyboard.press('Enter');
      assert.equal(await active(trigger), true, 'keyboard Cancel must restore the originating button');
      assert.equal(await heading(name).count(), 1);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      assert.equal(await active(confirm), true, 'Tab from Cancel must reach the explicit confirmation');
      await page.keyboard.press('Escape');
      assert.equal(await active(trigger), true, 'Escape must return to the originating button');
      assert.equal(await heading(name).count(), 1);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      assert.equal(await heading(name).count(), 0);
      assert.equal(await active(heading(listHeading)), true, 'successful deletion must focus the remaining list heading');
    }

    await openOrganizer();
    await label('記事標題').fill(id + '-保留記事');
    await label('內容').fill('合成資料');
    await btn('儲存記事').click();
    await label('記事標題').fill(id + '-刪除記事');
    await btn('儲存記事').click();
    await deleteWithKeyboard(id + '-刪除記事', '我的記事');
    await status('記事已刪除。');
    assert.equal(await heading(id + '-保留記事').count(), 1);

    await btn('日曆').click();
    await btn('新增行程').click();
    const settings = page.locator('summary').filter({ hasText: /^預設提醒設定$/ });
    const defaultReminder = label('新行程預設提醒'), eventReminder = label('提醒');
    assert.equal(await defaultReminder.isVisible(), false, 'reminder options must begin collapsed');
    assert.ok((await settings.boundingBox()).height >= 44);
    assert.equal(await settings.evaluate(el => Boolean(
      [...document.querySelectorAll('form')].find(form => form.textContent.includes('儲存行程'))
        .compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)), true);
    await settings.click();
    await defaultReminder.selectOption('day');
    assert.equal(await eventReminder.inputValue(), 'day');
    await settings.click();
    assert.equal(await defaultReminder.isVisible(), false);
    await label('行程名稱').fill(id + '-保留行程');
    await label('日期').fill('2027-03-01');
    await label('時間').fill('09:30');
    await eventReminder.selectOption('hour');
    await btn('儲存行程').click();
    assert.equal(await eventReminder.inputValue(), 'day', 'new form returns to default, not last per-event value');
    const [ics] = await Promise.all([
      page.waitForEvent('download'), btn('匯出 ' + id + '-保留行程 的行事曆檔').click(),
    ]);
    assert.match(await readFile(await ics.path(), 'utf8'), /BEGIN:VALARM[\s\S]*TRIGGER:-PT1H/);
    await label('行程名稱').fill(id + '-刪除行程');
    await label('日期').fill('2027-03-01');
    await btn('儲存行程').click();
    await btn('刪除 ' + id + '-刪除行程').click();
    await label('依日期篩選').fill('2027-03-02');
    await btn('查看所有日期').click();
    assert.equal(await btn('確認刪除').count(), 0, 'changing the date filter must not restore an abandoned confirmation');
    await deleteWithKeyboard(id + '-刪除行程', '行程列表');
    await status('行程已刪除。');
    assert.equal(await heading(id + '-保留行程').count(), 1);

    await page.reload();
    await openOrganizer();
    assert.equal(await heading(id + '-保留記事').count(), 1);
    assert.equal(await heading(id + '-刪除記事').count(), 0);
    await btn('日曆').click();
    await btn('新增行程').click();
    await btn('查看所有日期').click();
    assert.equal(await heading(id + '-保留行程').count(), 1);
    assert.equal(await heading(id + '-刪除行程').count(), 0);
    assert.equal(await defaultReminder.isVisible(), false);
    assert.equal(await eventReminder.inputValue(), 'day');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
    assert.deepEqual(sent, []);
    console.log(`PASS KDL organizer a11y ${wk ? 'WebKit' : 'Chromium'} ${width}px: safe keyboard focus, collapsed 44px settings, reminders/ICS, local reload, no data transmission`);
    await page.close();
  }
} finally { await browser.close(); }
