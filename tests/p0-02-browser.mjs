// New P0-02 UI and transaction regression. Isolated context; invented data only.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
try {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173');
  await page.getByRole('button',{name:'匯入 PDF / 題庫建立專案',exact:true}).click();
  await page.getByRole('button',{name:'貼上題庫純文字',exact:true}).click();
  const field=page.locator('textarea');
  const parse=page.getByRole('button',{name:'解析內容並預覽題數',exact:true});
  const create=page.getByRole('button',{name:'建立考試工作區分頁',exact:true});
  const valid='1. Pick? (A) Box (B) Circle 答案: B';
  const manualA='1. 下列哪一個是圓形？\n(A) 正方形\n(B) 圓形\n(C) 三角形\n答案：B\n\n2. 1+1 等於多少？\n(A) 2\n(B) 3\n(C) 4\n答案：A';
  await field.fill(manualA); await parse.click(); await page.getByText(/成功切分/).waitFor();
  assert.ok(await create.isEnabled());
  // Exact data check using the same browser module, before any workspace is saved.
  const parsed=await page.evaluate(async input=> (await import('/src/utils/pdfParserCore.js')).parseQuestionsWithDiagnostics(input),manualA);
  assert.equal(parsed.blocked,false); assert.deepEqual(parsed.questions.map(q=>[q.sourceNumber,q.answerIndex]),[[1,1],[2,0]]);

  await field.fill(valid+'\n20. Pick? (A) Box (B) Circle 答案: B'); await parse.click();
  await page.getByText(/原檔缺號提示：共 18 題/).waitFor();
  assert.ok(await create.isDisabled());
  await field.fill(valid); await parse.click(); await page.getByText(/成功切分/).waitFor();
  assert.ok(await create.isEnabled());
  await field.fill('1. Pick? (A) Box (B) Vitamin B'); assert.ok(await create.isDisabled());
  await parse.click(); await page.getByText(/未能識別可靠/).waitFor(); assert.ok(await create.isDisabled());
  await field.fill(valid); await parse.click(); assert.ok(await create.isEnabled());
  await page.getByRole('button',{name:'JSON 結構化匯入',exact:true}).click(); assert.ok(await create.isDisabled());
  await field.fill('[{"question":"Invented?","options":["Box","Circle"],"answerIndex":1,"answer":"A"}]'); await parse.click();
  await page.getByText(/格式解析錯誤/).waitFor(); assert.ok(await create.isDisabled());
  await page.getByRole('button',{name:'關閉抽屜',exact:true}).click();
  const project={id:'synthetic-p002',title:'Synthetic P002',questions:[{id:'q1',question:'Invented?',options:['Box','Circle'],answerIndex:1}],config:{questionCount:1,passingScore:80,shuffle:false},wrongQuestionIds:[],wrongCounts:{}};
  await page.evaluate(async p=>{const s=await import('/src/utils/storage.js');await s.saveProject(p);},project); await page.reload();
  await page.getByText('Synthetic P002',{exact:true}).waitFor();
  const saved=await page.evaluate(async()=> (await import('/src/utils/storage.js')).getAllProjects());
  // Invalid restore must be rejected before replacement; never accept a dialog in this case.
  await page.getByLabel('選擇備份檔案').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'kairos-backup',version:1,projects:[{...project,wrongCounts:[]}]}))});
  await page.getByText(/^還原失敗/).waitFor();
  assert.deepEqual(await page.evaluate(async()=> (await import('/src/utils/storage.js')).getAllProjects()),saved);
  // Force a synchronous error after the clear was queued. Check atomic rollback.
  await page.evaluate(async()=>{
    const storage=await import('/src/utils/storage.js'), original=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(){throw new Error('synthetic synchronous put failure');};
    try {let rejected=false;try{await storage.restoreProjects([{id:'never-commit'}]);}catch{rejected=true;}if(!rejected)throw new Error('restore unexpectedly resolved');}
    finally{IDBObjectStore.prototype.put=original;}
  });
  assert.deepEqual(await page.evaluate(async()=> (await import('/src/utils/storage.js')).getAllProjects()),saved);
  assert.deepEqual(errors,[]);
  console.log('PASS P0-02 manual A, blocked gaps/conflicts, stale preview invalidation, invalid backup preservation, synchronous restore rollback');
} finally {await browser.close();}
