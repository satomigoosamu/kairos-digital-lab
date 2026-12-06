import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try{for(const width of [320,390,1440]){
 const page=await browser.newPage({viewport:{width,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(process.env.BASE_URL||'http://127.0.0.1:5173');
 await page.evaluate(()=>localStorage.setItem('kairos.g18.converter.v1','{"version":9,"future":true}'));
 const button=name=>page.getByRole('button',{name,exact:true});await button('工程工具').click();await button('個人化換算').click();await page.getByText('本機設定版本不相容，暫用預設；下一次儲存會更新。',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>localStorage.getItem('kairos.g18.converter.v1')),'{"version":9,"future":true}');
 const precision=page.getByLabel('顯示小數位上限',{exact:true});await precision.selectOption('8');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('kairos.g18.converter.v1')).precision===8);const before=await page.evaluate(()=>localStorage.getItem('kairos.g18.converter.v1'));
 await page.evaluate(()=>{window.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='kairos.g18.converter.v1')throw Error('quota');return window.originalSet.call(this,k,v);};});await precision.selectOption('6');await page.getByText('無法儲存本機配置；目前變更僅保留在本頁。',{exact:true}).waitFor();assert.equal(await precision.inputValue(),'6');assert.equal(await page.evaluate(()=>localStorage.getItem('kairos.g18.converter.v1')),before);
 await page.evaluate(()=>{Storage.prototype.setItem=window.originalSet;delete window.originalSet;});await precision.selectOption('2');await page.reload();await button('個人化換算').click();assert.equal(await precision.inputValue(),'2');assert.deepEqual(errors,[]);console.log(`PASS W05G ${width}px: unknown-version bytes retained, explicit save, quota in-memory warning, retry and reload`);await page.close();
}}finally{await browser.close();}
