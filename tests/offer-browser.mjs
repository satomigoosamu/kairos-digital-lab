import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium,webkit,devices } from 'playwright';

const wk=process.env.KDL_WEBKIT==='1', staticDir=process.env.KDL_STATIC_DIR||'dist';
const browser=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try {
 for(const width of wk?[390]:[320,390,1440]){
  const page=await browser.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:800},colorScheme:width===390?'dark':'light'});
  const errors=[], writes=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.method()!=='GET'||r.postData())writes.push(r.method());});
  if(wk) {
    const header=(await readFile(staticDir+'/_headers','utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
    await page.route('https://kdl.test/**',route=>{
      const path=new URL(route.request().url()).pathname;
      const suffix=path==='/'?'/index.html':path;
      if(!/^\/(?:index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(suffix))return route.fulfill({status:404});
      return route.fulfill({path:staticDir+suffix,headers:path==='/'?{'content-security-policy':header}:{}});
    });
  }
  await page.goto(wk?'https://kdl.test/':process.env.BASE_URL||'http://127.0.0.1:5173');
  const btn=name=>page.getByRole('button',{name,exact:true});
  await btn('模組中心').click();
  await page.getByRole('searchbox',{name:'搜尋工具'}).fill('多件優惠');
  await page.locator('[data-module-icon="business-offer"]').waitFor();
  await btn('開啟折扣比價').click();
  const a=page.getByRole('group',{name:'方案 A',exact:true}),b=page.getByRole('group',{name:'方案 B',exact:true});
  const field=(g,n)=>g.getByLabel(n,{exact:true});
  assert.equal(await field(a,'優惠類型').evaluate(e=>getComputedStyle(e).appearance),'none');
  await btn('比較實付').click();
  await page.getByRole('alert').waitFor();
  assert.ok(await field(a,'原價（每件）').evaluate(e=>e.matches(':focus')));
  await field(a,'優惠類型').selectOption('second');
  await field(a,'原價（每件）').fill('150');
  await field(a,'第二件折數').fill('5');
  await field(b,'件數').fill('3');
  await field(b,'組合總價').fill('330');
  await field(b,'組合總價').press('Enter');
  await page.getByRole('heading',{name:'方案 B 的每件價格較低',exact:true}).waitFor();
  for(const n of ['每件 112.50','實付 225.00','每件 110.00','實付 330.00'])await page.getByText(n,{exact:true}).waitFor();
  if(process.env.KDL_OFFER_SCREEN)await page.screenshot({path:process.env.KDL_OFFER_SCREEN,fullPage:true});
  await field(a,'優惠類型').selectOption('off');
  assert.equal(await page.getByText('實付 225.00',{exact:true}).count(),0);
  await field(a,'件數').fill('2');
  await field(a,'整組現折金額').fill('301');
  await btn('比較實付').click();
  await page.getByText('現折金額不能超過原價合計。',{exact:true}).waitFor();
  await field(a,'整組現折金額').fill('80');
  await btn('比較實付').click();
  await page.getByRole('heading',{name:'兩個方案每件同價',exact:true}).waitFor();
  await field(a,'優惠類型').selectOption('percent');
  await field(a,'原價（每件）').fill('999999999999.99');
  await field(a,'件數').fill('9999');
  await field(a,'折數').fill('10');
  await btn('比較實付').click();
  await page.getByText('每件 999,999,999,999.99',{exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
  console.log(`PASS Offer comparison ${wk?'WebKit':'Chromium'} ${width}px: correct variant, unit price, order total, tie, errors, max and local only`);
  await page.close();
 }
}finally{await browser.close();}
