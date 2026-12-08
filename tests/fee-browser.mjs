import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium,webkit,devices } from 'playwright';

const wk=process.env.KDL_WEBKIT==='1', staticDir=process.env.KDL_STATIC_DIR||'dist';
const browser=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try{
 for(const width of wk?[390]:[320,390,1440]){
  const page=await browser.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:800},colorScheme:width===390?'dark':'light'});
  const errors=[],writes=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.method()!=='GET'||r.postData()||r.url().includes('984320000001.97'))writes.push(r.method());});
  if(wk){
   const header=(await readFile(staticDir+'/_headers','utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
   await page.route('https://kdl.test/**',route=>{
    const path=new URL(route.request().url()).pathname;
    const suffix=path==='/'?'/index.html':path;
    if(!/^\/(?:index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(suffix))return route.fulfill({status:404});
    return route.fulfill({path:staticDir+suffix,headers:path==='/'?{'content-security-policy':header}:{}});
   });
  }
  await page.goto(wk?'https://kdl.test/':process.env.BASE_URL||'http://127.0.0.1:5173');
  const btn=n=>page.getByRole('button',{name:n,exact:true});
  const label=n=>page.getByLabel(n,{exact:true});
  const txt=n=>page.getByText(n,{exact:true});
  await btn('模組中心').click();
  await page.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('平台抽成');
  await page.locator('[data-module-icon="business-fee"]').waitFor();
  await btn('開啟手續費後實收').click();
  await btn('計算').click();
  await page.getByRole('alert').waitFor();
  assert.ok(await label('售價').evaluate(e=>e.matches(':focus')));
  await label('售價').fill('1000');
  await label('比例手續費（%）').fill('３.５');
  await label('每筆固定手續費').fill('10');
  await label('每筆固定手續費').press('Enter');
  await txt('955.00').waitFor();
  await txt('45.00').waitFor();
  await btn('反推售價').click();
  assert.equal(await txt('955.00').count(),0);
  await label('目標實收').fill('1000');
  await btn('計算').click();
  await txt('1,046.63').waitFor();
  if(process.env.KDL_FEE_SCREEN)await page.screenshot({path:process.env.KDL_FEE_SCREEN,fullPage:true});
  await label('比例手續費（%）').fill('100');
  await btn('計算').click();
  await txt('比例手續費為 100%，增加售價也達不到這個目標。').waitFor();
  await label('比例手續費（%）').fill('100.01');
  await btn('計算').click();
  await txt('請輸入 0–100%，最多兩位小數。').waitFor();
  assert.equal(await txt('比例手續費為 100%，增加售價也達不到這個目標。').count(),0);
  await btn('算實收').click();
  await label('售價').fill('0.01');
  await label('比例手續費（%）').fill('50');
  await label('每筆固定手續費').fill('1');
  await btn('計算').click();
  await txt('−1.00').waitFor();
  await txt('手續費超過售價。').waitFor();
  await label('售價').fill('984320000001.97');
  await label('比例手續費（%）').fill('0');
  await btn('計算').click();
  await txt('984,320,000,000.97').waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
  console.log(`PASS Fee net ${wk?'WebKit':'Chromium'} ${width}px: net, exact minimum, 100%, invalid, negative, max and no upload`);
  await page.close();
 }
}finally{await browser.close();}
