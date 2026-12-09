import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
import {PDFDocument,degrees} from 'pdf-lib';
const wk=process.env.KDL_WEBKIT==='1', dir=process.env.KDL_STATIC_DIR||'dist', origin='https://kdl-page-reorder.test';
const csp=(await readFile(resolve(dir,'_headers'),'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
const b=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const file=async n=>{
 const pdf=await PDFDocument.create();
 for(let i=0;i<n;i++){const page=pdf.addPage([242+i*18,360]);page.setCropBox(16,24,205+i*18,312);page.setRotation(degrees(i*90));page.drawText('SYNTHETIC BODY '+(i+1),{x:40,y:200,size:15});}
 return {name:'synthetic-'+n+'.pdf',mimeType:'application/pdf',buffer:Buffer.from(await pdf.save())};
};
try{
 for(const width of wk?[390]:[320,390,1440]){
  const p=await b.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:800},colorScheme:width===390?'dark':'light',acceptDownloads:true});
  const outside=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/,async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin==='https://fonts.googleapis.com'&&u.pathname==='/css2'&&req.method()==='GET')return route.fulfill({status:200,contentType:'text/css',body:''});
   if(u.origin!==origin||req.method()!=='GET'||req.postData()){outside.push(u.origin);return route.abort();}
   const field=u.pathname==='/'?'/index.html':u.pathname;
   if(!/^\/(?:index\.html|release\.json|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(field))return route.fulfill({status:404});
   return route.fulfill({path:resolve(dir,'.'+field),headers:field==='/index.html'?{'content-security-policy':csp}:{}});
  });
  await p.goto(origin);
  const button=n=>p.getByRole('button',{name:n,exact:true});
  await button('模組中心').click();
  await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('PDF重排');
  await button('開啟PDF 頁面整理').click();
  await button('重排頁面').click();
  const choose=p.getByLabel('選擇 PDF',{exact:true}),target=p.getByRole('combobox',{name:'移到第幾位',exact:true});
  const preview=p.getByLabel('預覽頁碼',{exact:true}),generate=button('產生重排 PDF'), download=button('下載 PDF');
  assert.ok(await generate.isDisabled());
  await choose.setInputFiles(await file(4));
  await preview.selectOption('4');
  await p.getByRole('img',{name:'原檔第 4 頁預覽',exact:true}).waitFor();
  await target.selectOption('1');
  await button('移動第 4 頁').click();
  await p.getByRole('status').filter({hasText:'已將原第 4 頁移到第 1 位。'}).waitFor();
  await preview.selectOption('2');
  await p.getByRole('img',{name:'原檔第 2 頁預覽',exact:true}).waitFor();
  await target.selectOption('2');
  await button('移動第 2 頁').click();
  await p.getByText('查看新頁序',{exact:true}).click();
  const li=p.getByRole('list',{name:'新頁序',exact:true}).getByRole('listitem');
  assert.deepEqual(await li.allTextContents(),['第 1 位：原第 4 頁','第 2 位：原第 2 頁','第 3 位：原第 1 頁','第 4 位：原第 3 頁']);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.KDL_REORDER_SHOT&&width===390)await p.screenshot({path:process.env.KDL_REORDER_SHOT,fullPage:true});
  await generate.click();
  await p.getByRole('status').filter({hasText:'已重排 4 頁。'}).waitFor();
  await p.evaluate(()=>{
   const prev=URL.createObjectURL;
   window.capturePdf=null;
   URL.createObjectURL=function(blob){if(blob.type==='application/pdf')window.capturePdf=blob.arrayBuffer();return prev.call(this,blob);};
  });
  const [event]=await Promise.all([p.waitForEvent('download'),download.click()]);
  assert.equal(event.suggestedFilename(),'reordered.pdf');
  const bytes=Uint8Array.from(await p.evaluate(async()=>Array.from(new Uint8Array(await window.capturePdf))));
  const output=await PDFDocument.load(bytes);
  assert.deepEqual(output.getPages().map(x=>x.getRotation().angle),[270,90,0,180]);
  assert.deepEqual(output.getPages().map(x=>x.getCropBox().width),[259,223,205,241]);
  if(width===1440&&process.env.KDL_REORDER_PDF)await writeFile(process.env.KDL_REORDER_PDF,bytes);
  await button('收起原檔預覽').click();
  assert.equal(await download.count(),1);
  await button('預覽原檔').click();
  assert.equal(await li.count(),4);
  await button('恢復原順序').click();
  assert.equal(await download.count(),0);
  assert.ok(await generate.isDisabled());
  await choose.setInputFiles(await file(1));
  await p.getByText('只有一頁，不用重排。',{exact:true}).waitFor();
  await p.getByRole('img',{name:'原檔第 1 頁預覽',exact:true}).waitFor();
  assert.ok(await generate.isDisabled());
  assert.equal(await target.count(),0);
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
  await p.close();
  console.log(`PASS ${wk?'WebKit':'Chromium'} ${width}: search, preview and move to position, full order and rotations, restore and replace, no transfer`);
 }
}finally{await b.close();}
