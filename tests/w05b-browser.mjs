import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try{
 for(const width of [320,390,1440]){
 const page=await browser.newPage({viewport:{width,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.BASE_URL||'http://127.0.0.1:5173');
 await page.evaluate(async()=>{await (await import('/src/utils/storage.js')).saveProject({id:'w05b',title:'Synthetic backup preservation',createdAt:1,questions:[{id:'q',question:'Invented?',options:['A','B'],answerIndex:0}],config:{questionCount:1,passingScore:60,shuffle:false},wrongQuestionIds:[],wrongCounts:{}});localStorage.setItem('kairos_session_v1:w05b','synthetic-session');localStorage.setItem('kairos_study_prefs_v3',JSON.stringify({darkMode:true,activeDomain:'workbench'}));localStorage.setItem('kairos_workbench_v1',JSON.stringify({version:1,pinnedModuleIds:['study','g17-focus']}));localStorage.setItem('kairos.g18.converter.v1','synthetic-marker');});await page.reload();
 const button=name=>page.getByRole('button',{name,exact:true});const raw=()=>page.evaluate(()=>localStorage.getItem('kairos_workbench_v1'));
 const studyBefore=await page.evaluate(async()=>({projects:await(await import('/src/utils/storage.js')).getAllProjects(),session:localStorage.getItem('kairos_session_v1:w05b')}));const before=await raw();const others=await page.evaluate(()=>[localStorage.getItem('kairos_study_prefs_v3'),localStorage.getItem('kairos.g18.converter.v1')]);
 const downloadEvent=page.waitForEvent('download');await button('匯出工作台配置').click();const download=await downloadEvent;assert.equal(download.suggestedFilename(),'kairos-workbench-backup.json');
 const {readFile}=await import('node:fs/promises');const downloaded=JSON.parse(await readFile(await download.path(),'utf8'));assert.deepEqual(downloaded.workbench.pinnedModuleIds,['study','g17-focus']);assert.equal(downloaded.projects,undefined);
 const file=ids=>({name:'config.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'kairos-workbench-backup',version:1,workbench:{version:1,pinnedModuleIds:ids}}))});
 const upload=payload=>page.getByLabel('選擇工作台配置備份',{exact:true}).setInputFiles(payload);
 await upload(file(['g20-prompt','study']));const dialog=page.getByRole('dialog',{name:'還原工作台配置？',exact:true});await dialog.waitFor();assert.equal(await button('取消還原配置').evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Escape');assert.equal(await raw(),before);
 await upload(file(['g20-prompt','study']));await button('取消還原配置').click();assert.equal(await raw(),before);
 await upload(file(['missing']));await page.getByText(/包含不支援的版本、未知或重複工具/).waitFor();assert.equal(await raw(),before);
 await upload({name:'large.json',mimeType:'application/json',buffer:Buffer.alloc(262145,32)});await page.getByText('工作台配置備份不可超過 256 KB。',{exact:true}).waitFor();assert.equal(await raw(),before);
 await upload(file(['g20-prompt','study']));await dialog.waitFor();
 await page.evaluate(()=>{window.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='kairos_workbench_v1')throw new Error('quota');return window.originalSet.call(this,key,value);};});
 await button('確認還原配置').click();await page.getByText(/還原未儲存，原有工作台配置保留/).waitFor();assert.equal(await raw(),before);assert.equal(await button('開啟番茄鐘').count(),1);await page.evaluate(()=>{Storage.prototype.setItem=window.originalSet;delete window.originalSet;});
 await upload(file(['g20-prompt','study']));await button('確認還原配置').click();assert.deepEqual(JSON.parse(await raw()).pinnedModuleIds,['g20-prompt','study']);await button('開啟Prompt 範本').waitFor();assert.equal(await button('開啟番茄鐘').count(),0);await page.reload();await button('開啟Prompt 範本').waitFor();
 assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('kairos_study_prefs_v3'),localStorage.getItem('kairos.g18.converter.v1')]),others);
 await upload(file([]));await page.getByText(/此備份為空工作台/).waitFor();await button('確認還原配置').click();await page.getByText('工作台尚未放入工具。',{exact:true}).waitFor();assert.deepEqual(JSON.parse(await raw()).pinnedModuleIds,[]);
 assert.deepEqual(await page.evaluate(async()=>({projects:await(await import('/src/utils/storage.js')).getAllProjects(),session:localStorage.getItem('kairos_session_v1:w05b')})),studyBefore);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));if(width===390)await page.screenshot({path:'test-artifacts/w05b-backup.png',fullPage:true});assert.deepEqual(errors,[]);console.log(`PASS W05B ${width}px: export, preview, cancel/Escape, validation, quota preserves UI/storage, restore/reload, empty, unrelated preferences preserved`);await page.close();
 }
}finally{await browser.close();}
