import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const b=await chromium.launch({headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try {
 for(const width of [390,1440]) {
  const p=await b.newPage({viewport:{width,height:820},acceptDownloads:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const btn=name=>p.getByRole('button',{name,exact:true});
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:5173');
  async function tool(key,label){await btn('模組中心').click();await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill(key);await btn('開啟'+label).click();await p.getByRole('heading',{name:label,exact:true}).waitFor();}
  await btn('番茄鐘').click();const toggle=btn('番茄鐘快捷欄');
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');await toggle.click();assert.equal(await toggle.getAttribute('aria-pressed'),'true');
  await btn('我的工作台').click();
  const quick=btn('快捷番茄鐘'), dock=p.getByRole('region',{name:'番茄鐘快捷欄',exact:true});
  const rail=p.getByRole('navigation',{name:'工作台快捷欄',exact:true});
  const r=await rail.boundingBox();if(width===390)assert.ok(r.y+r.height>=819);else assert.ok(r.x<20&&r.width<70);
  await quick.click();await dock.waitFor();
  await btn('開始快捷番茄鐘').click();await btn('暫停快捷番茄鐘').waitFor();
  await btn('學習工具').click();await quick.click();await btn('暫停快捷番茄鐘').click();await btn('繼續快捷番茄鐘').waitFor();
  await btn('番茄鐘').click();await toggle.click();await btn('我的工作台').click();assert.equal(await dock.count(),0);assert.equal(await quick.count(),0);
  await tool('記事本','記事本與日曆');
  await p.getByLabel('記事標題',{exact:true}).fill('合成記事');await p.getByLabel('內容',{exact:true}).fill('只留本機');await btn('儲存記事').click();
  await p.getByText('合成記事',{exact:true}).waitFor();await p.reload();await tool('記事本','記事本與日曆');await p.getByText('合成記事',{exact:true}).waitFor();
  await btn('日曆').click();await btn('新增行程').click();await p.getByLabel('行程名稱',{exact:true}).fill('合成行程');
  await p.getByLabel('日期',{exact:true}).fill('2027-03-01');await p.getByLabel('時間',{exact:true}).fill('09:30');
  await p.getByLabel('提醒',{exact:true}).selectOption('hour');await btn('儲存行程').click();
  const [ics]=await Promise.all([p.waitForEvent('download'),btn('匯出 合成行程 的行事曆檔').click()]);
  assert.match(await readFile(await ics.path(),'utf8'),/BEGIN:VALARM[\s\S]*TRIGGER:-PT1H/);
  await tool('複利','單利與複利計算機');await p.getByLabel('本金',{exact:true}).fill('10000');await p.getByLabel('年利率 (%)',{exact:true}).fill('5');await p.getByLabel('年數',{exact:true}).fill('2');
  await btn('試算').click();await p.getByText('11,025.00',{exact:true}).waitFor();await btn('單利').click();await btn('試算').click();await p.getByText('11,000.00',{exact:true}).waitFor();
  await tool('字數統計','文書工具');
  await p.getByLabel('選擇 PDF',{exact:true}).setInputFiles('tests/fixtures/columns/single-column-control.pdf');
  await p.getByLabel('擷取結果',{exact:true}).waitFor();
  assert.ok((await p.getByLabel('擷取結果',{exact:true}).inputValue()).trim().length>20);
  await btn('字數統計').click();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);
  console.log(`PASS KDL Suite R2 ${width}px: persistent dock switch, running timer across routes, notes reload, ICS, interest, documents`);
  await p.close();
 }
}finally{await b.close();}
