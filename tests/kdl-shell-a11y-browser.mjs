import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, devices, webkit } from 'playwright';

const wk = process.env.KDL_WEBKIT === '1';
const staticDir = process.env.KDL_STATIC_DIR || 'dist';
const isolated = wk || Boolean(process.env.KDL_STATIC_DIR);
const browser = await (wk ? webkit : chromium).launch({
  headless: true,
  ...(!wk && process.env.BROWSER_EXE ? { executablePath: process.env.BROWSER_EXE } : {}),
});
const baseUrl = isolated ? 'https://kdl.test/' : (process.env.BASE_URL || 'http://127.0.0.1:5173');
const origin = new URL(baseUrl).origin;
const isFontStylesheet = req => {
  const url = new URL(req.url());
  return req.method() === 'GET' && url.origin === 'https://fonts.googleapis.com' && url.pathname === '/css2';
};

try {
  const csp = isolated ? (await readFile(staticDir + '/_headers', 'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)?.[1]?.trim() : null;
  if (isolated) assert.ok(csp, 'build CSP is required');
  for (const width of wk ? [320, 390] : [320, 390, 1440]) {
    const page = await browser.newPage({
      ...(wk ? devices['iPhone 13'] : {}),
      viewport: { width, height: 844 },
      colorScheme: width === 390 ? 'dark' : 'light',
    });
    const errors = [], outbound = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', req => {
      if (!isFontStylesheet(req) && (new URL(req.url()).origin !== origin || req.method() !== 'GET')) outbound.push(req.url());
    });
    // Stub the existing font stylesheet; no request leaves the test environment.
    await page.route(url => url.origin !== origin, route => isFontStylesheet(route.request())
      ? route.fulfill({ contentType: 'text/css', body: '' }) : route.abort());
    if (isolated) await page.route('https://kdl.test/**', route => {
      const path = new URL(route.request().url()).pathname;
      const suffix = path === '/' ? '/index.html' : path;
      if (!/^\/(?:index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(suffix)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: staticDir + suffix, headers: path === '/' ? { 'content-security-policy': csp } : {} });
    });
    await page.goto(baseUrl);
    const button = name => page.getByRole('button', { name, exact: typeof name === 'string' });
    const question = n => `Synthetic shell question ${n}?`;
    const bankName = n => `Shell Bank ${n}`;
    const bankButton = n => button(new RegExp(`^${bankName(n)}`));
    const focused = locator => locator.evaluate(element => element === document.activeElement);

    async function createBank(n) {
      await button(n === 1 ? '匯入題庫' : /^新增考試專案/).click();
      const dialog = page.getByRole('dialog', { name: '匯入題庫', exact: true });
      await dialog.getByRole('button', { name: '貼上 JSON', exact: true }).click();
      await dialog.locator('textarea').fill(JSON.stringify([{ id: `q${n}`, question: question(n), options: ['Alpha', 'Beta'], answerIndex: 0 }]));
      await dialog.getByRole('button', { name: '預覽題目', exact: true }).click();
      await dialog.getByPlaceholder('例如：工安練習').fill(bankName(n));
      await dialog.getByRole('button', { name: '建立工作區', exact: true }).click();
      await dialog.waitFor({ state: 'hidden' });
      await page.getByRole('heading', { name: question(n), exact: true }).waitFor();
    }

    await createBank(1);
    await createBank(2);
    await page.getByText(bankName(1), { exact: true }).waitFor();
    assert.equal(await bankButton(1).count(), 1, 'the inactive question bank must be a semantic button');
    assert.equal(await bankButton(1).getAttribute('aria-pressed'), 'false');
    assert.equal(await bankButton(2).getAttribute('aria-pressed'), 'true');
    for (const n of [1, 2]) {
      assert.equal(await bankButton(n).evaluate(el => el.tagName), 'BUTTON');
      assert.equal(await bankButton(n).locator('button, input, [role="button"]').count(), 0);
    }

    const theme = button('切換至暖紙白日間模式');
    const themeBox = await theme.boundingBox();
    assert.ok(themeBox && themeBox.width >= 44 && themeBox.height >= 44, JSON.stringify(themeBox));
    await theme.focus();
    await page.keyboard.press('Tab');
    assert.ok(await focused(bankButton(1)), 'Tab reaches the inactive question bank');
    await page.keyboard.press('Space');
    await page.getByRole('heading', { name: question(1), exact: true }).waitFor();
    assert.equal(await bankButton(1).getAttribute('aria-pressed'), 'true');
    assert.equal(await bankButton(2).getAttribute('aria-pressed'), 'false');
    assert.ok(await focused(bankButton(1)), 'switching banks preserves keyboard focus');

    const rename = button('重新命名分頁');
    const remove = button('刪除此考試分頁');
    await page.keyboard.press('Tab');
    assert.ok(await focused(rename), 'rename remains an independent control');
    await page.keyboard.press('Enter');
    const input = page.getByRole('textbox', { name: '分頁名稱', exact: true });
    await input.fill('Unsaved shell rename');
    await page.keyboard.press('Escape');
    await bankButton(1).waitFor();
    assert.ok(await focused(bankButton(1)), 'canceling rename returns to the bank selector');
    await remove.focus();
    await page.keyboard.press('Tab');
    assert.ok(await focused(bankButton(2)), 'Tab reaches the other bank past its sibling actions');
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: question(2), exact: true }).waitFor();
    assert.ok(await focused(bankButton(2)));
    assert.equal(await bankButton(2).getAttribute('aria-pressed'), 'true');

    await theme.focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('html').evaluate(element => element.classList.contains('dark')), false);
    assert.ok(await focused(button('切換至深色專注考場模式')));
    await page.reload();
    await page.getByRole('heading', { name: question(2), exact: true }).waitFor();
    assert.equal(await bankButton(2).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('html').evaluate(element => element.classList.contains('dark')), false);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(outbound, []);
    assert.deepEqual(errors, []);
    console.log(`PASS KDL-SHELL ${wk ? 'WebKit' : 'Chromium'} ${width}px: native bank focus and activation, pressed state, separate actions and rename cancel, theme target and persistence, no document overflow or upload`);
    await page.close();
  }
} finally { await browser.close(); }
