import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const key='kdl.inspection.v1';
try{
 for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:840},acceptDownloads:true}), errors=[], transmissions=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.postData()||r.url().includes('inspection-canary'))transmissions.push(r.method());});
  await page.addInitScript(()=>{
   const native=HTMLAnchorElement.prototype.click;
   HTMLAnchorElement.prototype.click=function(){
    if(this.href.startsWith('blob:')&&this.hasAttribute('download'))window.requestedInspectionFilename=this.download;
    return native.call(this);
   };
  });
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:5173');
  const btn=name=>page.getByRole('button',{name,exact:true});
  const stored=()=>page.evaluate(k=>localStorage.getItem(k),key);
  const open=async()=>{await btn('模組中心').click();await page.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('記事本');await btn('開啟記事本與日曆').click();await btn('開啟舊巡檢草稿').click();await page.getByRole('heading',{name:'現場巡檢與交接',exact:true}).waitFor();};
  await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({version:1,title:'',rows:[{id:1,label:'確認交接待辦',status:'pending',note:''},{id:2,label:'記錄現場觀察',status:'pending',note:''}]})),key);
  const legacy=await stored();
  await open();
  const title=page.getByLabel(/^交接名稱/);
  const status=(i,label)=>page.getByRole('group',{name:`第 ${i} 項狀態`,exact:true}).getByRole('button',{name:label,exact:true});
  assert.equal(await status(1,'未檢').getAttribute('aria-pressed'),'true');
  assert.equal(await status(2,'未檢').getAttribute('aria-pressed'),'true');
  await title.fill('合成巡檢 inspection-canary');
  await status(1,'已完成').click();
  await status(2,'待追蹤').click();
  await page.getByLabel('第 2 項備註',{exact:true}).fill('合成待辦\n下一班確認');
  assert.equal(await stored(),legacy);
  await btn('新增巡檢項目').click();
  await btn('下載交接文字').click();
  await page.getByRole('alert').getByText(/請填寫每個項目的名稱/).waitFor();
  await page.getByLabel('第 3 項名稱',{exact:true}).fill('檢查合成記錄');
  const [file]=await Promise.all([page.waitForEvent('download'),btn('下載交接文字').click()]);
  assert.equal(await page.evaluate(()=>window.requestedInspectionFilename),'kdl-inspection-handoff.txt');
  // Headless hosts may replace the suggested name. Verify the app request and the actual downloaded UTF-8 content independently.
  assert.match(file.suggestedFilename(),/^(?:kdl-inspection-handoff\.txt|download(?:\.txt)?)$/);
  const body=await readFile(await file.path(),'utf8');
  assert.match(body,/合成巡檢 inspection-canary/);
  assert.match(body,/已完成 1 項｜待追蹤 1 項｜未檢 1 項/);
  assert.match(body,/【待追蹤】\n・記錄現場觀察\n  合成待辦\n  下一班確認/);
  assert.equal(await stored(),legacy);
  await btn('儲存本機草稿').click();
  await page.getByText('草稿已存在此瀏覽器。',{exact:true}).waitFor();
  const saved=await stored();assert.ok(saved);
  await page.reload();await open();
  assert.equal(await title.inputValue(),'合成巡檢 inspection-canary');
  assert.equal(await status(2,'待追蹤').getAttribute('aria-pressed'),'true');
  assert.equal(await page.getByLabel('第 2 項備註',{exact:true}).inputValue(),'合成待辦\n下一班確認');
  await page.evaluate(k=>{const x=JSON.parse(localStorage.getItem(k));x.title='另一頁的合成變更';localStorage.setItem(k,JSON.stringify(x));},key);
  await btn('儲存本機草稿').click();
  await page.getByRole('alert').getByText(/未覆蓋/).waitFor();
  assert.equal(JSON.parse(await stored()).title,'另一頁的合成變更');
  assert.equal(await title.inputValue(),'合成巡檢 inspection-canary');
  await btn('返回模組中心').click();await open();
  assert.equal(await title.inputValue(),'另一頁的合成變更');
  page.once('dialog',d=>d.accept());
  await btn('清除本機草稿').click();
  await page.getByText(/已清除本機草稿/).waitFor();assert.equal(await stored(),null);
  assert.equal(await title.inputValue(),'另一頁的合成變更');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(transmissions,[]);assert.deepEqual(errors,[]);
  console.log('PASS KDL-INSPECT '+width+'px: pending by default, explicit local draft, conflict preserved, TXT handoff, reload and clear');
  await page.close();
 }
}finally{await browser.close();}
