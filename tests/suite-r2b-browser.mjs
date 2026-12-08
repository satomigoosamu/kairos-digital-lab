import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {PDFDocument} from 'pdf-lib';
import * as XLSX from 'xlsx';
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const png=[137,80,78,71,13,10,26,10];
try{
 for(const width of [320,390,1440]){
  const p=await browser.newPage({viewport:{width,height:820},acceptDownloads:true}),errors=[],sent=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.postData()||r.url().includes('fixture-r2b-canary'))sent.push(r.method());});
  await p.goto(process.env.BASE_URL||'http://127.0.0.1:5173');
  const btn=n=>p.getByRole('button',{name:n,exact:true});
  async function open(key,label){await btn('模組中心').click();await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill(key);await btn('開啟'+label).click();await p.getByRole('heading',{name:label,exact:true}).waitFor();}
  async function download(name){const [d]=await Promise.all([p.waitForEvent('download'),btn(name).click()]);return await readFile(await d.path());}
  await open('二維碼','QR Code 產生器');
  const input=p.getByLabel('文字或網址',{exact:true});
  await input.fill('測試🙂 https://example.com/fixture-r2b-canary');await btn('產生 QR Code').click();
  await p.getByRole('img',{name:'產生的 QR Code',exact:true}).waitFor();
  assert.deepEqual([...(await download('下載 PNG')).subarray(0,8)],png);
  assert.match((await download('下載 SVG')).toString(),/<svg\b/);
  await input.fill('新的內容');assert.equal(await p.getByRole('img',{name:'產生的 QR Code'}).count(),0);
  await open('合併 PDF','PDF 合併與拆分');
  const a=await PDFDocument.create();a.addPage([210,100]);a.addPage([240,100]);
  const b=await PDFDocument.create();b.addPage([300,100]);
  const aPayload={name:'a.pdf',mimeType:'application/pdf',buffer:Buffer.from(await a.save())};
  const bPayload={name:'b.pdf',mimeType:'application/pdf',buffer:Buffer.from(await b.save())};
  await p.getByLabel('選擇要合併的 PDF',{exact:true}).setInputFiles([aPayload,bPayload]);
  await btn('合併').click();
  const merged=await PDFDocument.load(await download('下載 PDF'));
  assert.deepEqual(merged.getPages().map(x=>x.getWidth()),[210,240,300]);
  await btn('擷取頁面').click();
  await p.getByLabel('選擇 PDF',{exact:true}).setInputFiles(aPayload);
  await p.getByLabel('頁碼',{exact:true}).fill('2');await btn('擷取').click();
  const picked=await PDFDocument.load(await download('下載 PDF'));
  assert.deepEqual(picked.getPages().map(x=>x.getWidth()),[240]);
  await open('XLSX','CSV 與 Excel 互轉');
  await p.getByLabel('選擇 CSV',{exact:true}).setInputFiles({name:'text.csv',mimeType:'text/csv',buffer:Buffer.from('0007,繁中,=1+1\r\n')});
  const xlsx=await download('下載 Excel');
  const sheet=XLSX.read(xlsx).Sheets['工作表1'];
  assert.equal(sheet.A1.v,'0007');assert.equal(sheet.B1.v,'繁中');assert.equal(sheet.C1.v,'=1+1');assert.equal(sheet.C1.f,undefined);
  await btn('Excel 轉 CSV').click();
  await p.getByLabel('選擇 XLSX',{exact:true}).setInputFiles({name:'roundtrip.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:xlsx});
  await p.getByLabel('工作表',{exact:true}).waitFor();
  assert.match((await download('下載 CSV')).toString('utf8'),/"0007","繁中","'=1\+1"/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(sent,[]);
  console.log(`PASS R2B ${width}px: QR PNG/SVG files, PDF output page order + extraction, XLSX reopen and CSV literal safety`);
  await p.close();
 }
}finally{await browser.close();}
