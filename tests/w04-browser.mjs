import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try {
 for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:5173');
  const button=name=>page.getByRole('button',{name,exact:true});
  const pins=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kairos_workbench_v1')).pinnedModuleIds);
  await page.evaluate(async()=>{
   localStorage.setItem('kairos_workbench_v1',JSON.stringify({version:1,pinnedModuleIds:['g20-prompt','study','g17-focus']}));
   localStorage.setItem('kairos_study_prefs_v3',JSON.stringify({darkMode:true,activeDomain:'workbench'}));
   localStorage.setItem('kairos.g18.converter.v1',JSON.stringify({version:1,pinned:['temperature'],shortcuts:[],history:[],precision:6}));
   const {saveProject}=await import('/src/utils/storage.js');
   for(let i=1;i<=2;i++)await saveProject({id:`w04-${i}`,title:`Synthetic W04 ${i}`,createdAt:i,questions:[{id:'q',question:'Invented?',options:['A','B'],answerIndex:0}],config:{questionCount:1,passingScore:60,shuffle:false},wrongQuestionIds:[],wrongCounts:{}});
  });
  await page.reload();await page.getByRole('heading',{name:'我的工作台',exact:true}).waitFor();
  const before=await page.evaluate(async()=>({projects:await(await import('/src/utils/storage.js')).getAllProjects(),converter:localStorage.getItem('kairos.g18.converter.v1')}));
  await button('調整常用工具').click();
  assert.equal(await button('上移Prompt 範本').isDisabled(),true);assert.equal(await button('下移番茄鐘').isDisabled(),true);
  await button('上移題庫練習室').focus();await page.keyboard.press('Enter');
  assert.deepEqual(await pins(),['study','g20-prompt','g17-focus']);
  await button('下移題庫練習室').click();assert.deepEqual(await pins(),['g20-prompt','study','g17-focus']);
  await button('移除Prompt 範本捷徑').click();assert.deepEqual(await pins(),['study','g17-focus']);
  assert.equal(await page.getByRole('checkbox',{name:'Prompt 範本',exact:true}).evaluate(el=>el===document.activeElement),true);
  await page.getByRole('checkbox',{name:'Prompt 範本',exact:true}).check();assert.deepEqual(await pins(),['study','g17-focus','g20-prompt']);
  await page.getByLabel('職業預設',{exact:true}).selectOption('engineering');await button('套用預設').click();
  await page.getByRole('dialog',{name:'套用工程預設？',exact:true}).waitFor();
  await page.keyboard.press('Escape');assert.deepEqual(await pins(),['study','g17-focus','g20-prompt']);
  await button('套用預設').click();await button('確認變更').click();assert.deepEqual(await pins(),['g18-converter','g19-calculator','engineering-legacy','g17-focus']);
  assert.equal(await page.getByLabel('職業預設',{exact:true}).inputValue(),'custom');
  await page.getByLabel('職業預設',{exact:true}).selectOption('administration');await page.getByText(/尚未加入獨立行政工具/).waitFor();
  await button('套用預設').click();await button('確認變更').click();assert.deepEqual(await pins(),['g20-prompt','ai-question-bank','g17-focus']);
  await page.getByLabel('職業預設',{exact:true}).selectOption('learning');await button('套用預設').click();await button('確認變更').click();assert.deepEqual(await pins(),['study','g17-focus','g20-prompt']);
  await button('恢復初始工具').click();await button('取消變更').click();assert.deepEqual(await pins(),['study','g17-focus','g20-prompt']);
  await button('恢復初始工具').click();await button('確認變更').click();assert.deepEqual(await pins(),['study','g18-converter','g19-calculator','g17-focus']);
  await button('完成調整').click();await page.reload();
  assert.equal(await page.getByRole('button',{name:/^開啟/}).count(),4);
  const after=await page.evaluate(async()=>({projects:await(await import('/src/utils/storage.js')).getAllProjects(),converter:localStorage.getItem('kairos.g18.converter.v1')}));assert.deepEqual(after,before);
  await button('開啟番茄鐘').click();await page.getByRole('button',{name:/^開始/}).first().click();await button('我的工作台').click();
  await button('調整常用工具').click();await button('恢復初始工具').click();await button('確認變更').click();await button('完成調整').click();await button('開啟番茄鐘').click();await page.getByRole('button',{name:/^暫停/}).first().waitFor();
  await button('我的工作台').click();await button('調整常用工具').click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(width===1440)await page.screenshot({path:'test-artifacts/w04-workbench-management.png',fullPage:true});
  assert.deepEqual(errors,[]);console.log(`PASS W04 ${width}px: keyboard sort, remove/re-add, all presets, cancel/Escape/reset, reload, two projects/G18 preserved, timer kept running`);
  await page.close();
 }
}finally{await browser.close();}
