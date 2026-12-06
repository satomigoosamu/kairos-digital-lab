// Synthetic PDFs only. Never use customer documents or a daily browser profile.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fixture=new URL('./fixtures/columns/',import.meta.url);
const cases=JSON.parse(readFileSync(new URL('expected.json',fixture),'utf8').replace(/^\uFEFF/,''));
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const url=process.env.BASE_URL||'http://127.0.0.1:5173';
try {
 for(const c of cases){
  const page=await browser.newPage();page.setDefaultTimeout(10000);
  await page.goto(url);
  const bytes=[...readFileSync(new URL(c.id+'.pdf',fixture))];
  const r=await page.evaluate(async bytes=>(await import('/src/utils/pdfParser.js')).parsePdfFileWithDiagnostics(new File([new Uint8Array(bytes)],'synthetic.pdf',{type:'application/pdf'})),bytes);
  const mustBlock=['two-column-staggered','two-column-swapped-order','two-column-aligned-options'].includes(c.id);
  if(mustBlock){assert.equal(r.blocked,true,`${c.id}: unreliable columns must be blocked`);assert.match(r.warnings.join(' '),/第 1 頁.*多欄/);assert.equal(r.questions.length,0);}
  else {assert.equal(r.blocked,false,c.id);assert.deepEqual(r.questions.map(q=>[q.sourceNumber,q.question,q.options,q.answerIndex]),c.expected);}
  await page.getByRole('button',{name:'匯入 PDF / 題庫建立專案',exact:true}).click();
  const input=page.locator('input[accept=".pdf,.json,.txt"]');
  // Seed a valid preview first; unsafe replacement must not leave it actionable.
  await input.setInputFiles({name:'synthetic-valid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify([{id:'q1',question:'Synthetic?',options:['A','B'],answerIndex:0}]))});
  const create=page.getByRole('button',{name:'建立考試工作區分頁',exact:true});
  await page.getByText('成功切分',{exact:false}).waitFor();assert.equal(await create.isEnabled(),true);
  const snapshot=await page.evaluate(async()=>{
   const storage=await import('/src/utils/storage.js');
   await storage.saveProject({id:'synthetic-existing',title:'Existing synthetic project',createdAt:1,questions:[{id:'existing',question:'Preserve me?',options:['A','B'],answerIndex:0}],config:{questionCount:1,passingScore:80,shuffle:false},wrongQuestionIds:[],wrongCounts:{}});
   localStorage.setItem('kairos_session_v1:synthetic-existing','synthetic-session-marker');
   return {projects:await storage.getAllProjects(),session:localStorage.getItem('kairos_session_v1:synthetic-existing')};
  });
  await input.setInputFiles({name:c.id+'.pdf',mimeType:'application/pdf',buffer:Buffer.from(bytes)});
  if(mustBlock){
   await page.getByText(/第 1 頁.*多欄/).waitFor();assert.equal(await create.isDisabled(),true);
   await create.evaluate(el=>el.click());
   assert.deepEqual(await page.evaluate(async()=>({projects:await(await import('/src/utils/storage.js')).getAllProjects(),session:localStorage.getItem('kairos_session_v1:synthetic-existing')})),snapshot);
   if(c.id==='two-column-staggered')for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:950});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(width===390)await page.screenshot({path:'test-artifacts/p0-columns-blocked.png',fullPage:true});
   }
  }else {await page.getByText('成功切分',{exact:false}).waitFor();assert.equal(await create.isEnabled(),true);}
  console.log(`PASS columns ${c.id}: ${mustBlock?'page warning, blocked, stale preview cleared, no project write':'exact contents preserved'}`);
  await page.close();
 }
}finally{await browser.close();}
