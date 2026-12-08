import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { chromium,webkit,devices } from 'playwright';
import { PDFDocument, PDFName } from 'pdf-lib';
const nativeWebkit=process.env.KDL_WEBKIT==='1';
const browser=await (nativeWebkit?webkit:chromium).launch({headless:true,...(!nativeWebkit&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const exif=Buffer.from('ffe1002245786966000049492a0008000000010012010300010000000600000000000000','hex');
function imageSize(page) {
 const x=page.node.Resources().lookup(PDFName.of('XObject'));
 const [stream]=x.keys().map(k=>x.lookup(k));
 return ['Width','Height'].map(k=>stream.dict.lookup(PDFName.of(k)).asNumber());
}
try {
 for (const width of nativeWebkit?[390]:[320,390,1440]) {
  const p=await browser.newPage({...(nativeWebkit?devices['iPhone 13']:{}),viewport:{width,height:820},acceptDownloads:true});
  const errors=[],outbound=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.postData()||r.method()!=='GET'||r.url().includes('kdl-image-private-fixture'))outbound.push(r.url());});
  if(nativeWebkit){
   const header=(await readFile('dist/_headers','utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
   await p.route('https://kdl.test/**',route=>{
    const pathname=new URL(route.request().url()).pathname;
    const suffix=pathname==='/'?'/index.html':pathname;
    if(!/^\/(?:index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(suffix))return route.fulfill({status:404});
    return route.fulfill({path:'dist'+suffix,headers:pathname==='/'?{'content-security-policy':header}:{}});
   });
  }
  await p.goto(nativeWebkit?'https://kdl.test/':process.env.BASE_URL||'http://127.0.0.1:5173');
  const btn=name=>p.getByRole('button',{name,exact:true});
  const dl=p.getByRole('link',{name:'下載 PDF',exact:true});
  await btn('模組中心').click();
  await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('照片轉 PDF');
  await btn('開啟圖片轉 PDF').click();
  await p.getByRole('heading',{name:'圖片轉 PDF',exact:true}).waitFor();
  const chosen=p.locator('#kdl-image-pdf-files');
  const images=await p.evaluate(()=>{
    const build=(w,h,kind,color,clear)=>{
     const c=document.createElement('canvas');c.width=w;c.height=h;
     const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
     if(clear)ctx.clearRect(0,0,w/2,h/2);
     return c.toDataURL(kind).split(',')[1];
    };
    return [build(40,28,'image/png','#cf0022',true),build(20,10,'image/jpeg','#006a36',false)];
  });
  const rawJpg=Buffer.from(images[1],'base64');
  const a={name:'kdl-image-private-fixture-透明.png',mimeType:'image/png',buffer:Buffer.from(images[0],'base64')};
  const b={name:'旋轉.jpg',mimeType:'image/jpeg',buffer:Buffer.concat([rawJpg.subarray(0,2),exif,rawJpg.subarray(2)])};
  await chosen.setInputFiles([a,b]);
  await btn('上移 '+b.name).click();
  await p.getByLabel('紙張',{exact:true}).selectOption('landscape');
  await btn('產生 PDF').click();
  await dl.waitFor();
  const [download]=await Promise.all([p.waitForEvent('download'),dl.click()]);
  const bytes=await readFile(await download.path());
  const doc=await PDFDocument.load(bytes);
  assert.deepEqual(doc.getPages().map(imageSize),[[10,20],[40,28]]);
  assert.ok(doc.getPages().every(s=>Math.abs(s.getWidth()-841.89)<.1&&Math.abs(s.getHeight()-595.28)<.1));
  if(process.env.KDL_PDF_EVIDENCE)await writeFile(process.env.KDL_PDF_EVIDENCE,bytes);
  await btn('移除 '+a.name).click();
  assert.equal(await dl.count(),0);
  await p.getByLabel('紙張',{exact:true}).selectOption('portrait');
  await btn('產生 PDF').click();
  const [single]=await Promise.all([p.waitForEvent('download'),dl.click()]);
  const singleDoc=await PDFDocument.load(await readFile(await single.path()));
  assert.equal(singleDoc.getPageCount(),1);assert.ok(singleDoc.getPage(0).getHeight()>singleDoc.getPage(0).getWidth());
  await chosen.setInputFiles({name:'假的.png',mimeType:'image/png',buffer:Buffer.from('not an image')});
  assert.equal(await dl.count(),0);
  await btn('產生 PDF').click();
  await p.getByRole('alert').filter({hasText:'只支援有效的 JPG、PNG'}).waitFor();
  assert.equal(await dl.count(),0);
  await chosen.setInputFiles(Array.from({length:13},(_,i)=>({...a,name:i+'.png'})));
  await p.getByRole('alert').filter({hasText:'最多'}).waitFor({timeout:1200}).catch(()=>p.getByText('一次可選 1–12 張圖片。',{exact:true}).waitFor());
  await chosen.setInputFiles([a,b]);
  await p.evaluate(()=>{
    const original=HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob=function(callback,...rest){
      original.call(this,blob=>{window.kdlPendingBlob=()=>callback(blob);},...rest);
    };
  });
  await btn('產生 PDF').click();
  await p.waitForFunction(()=>typeof window.kdlPendingBlob==='function');
  await btn('取消').click();
  await p.evaluate(()=>window.kdlPendingBlob());
  await btn('產生 PDF').isEnabled();
  assert.equal(await dl.count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log(`PASS image→PDF ${nativeWebkit?'WebKit':'Chromium'} ${width}px: ordered PNG/JPG, EXIF rotation, A4 orientations, stale output, cancel, no uploads`);
  await p.close();
 }
} finally { await browser.close(); }
