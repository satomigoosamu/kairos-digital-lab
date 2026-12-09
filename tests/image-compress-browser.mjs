import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';

const wk=process.env.KDL_WEBKIT==='1',dir=process.env.KDL_STATIC_DIR||'dist',origin='https://img-compress.test';
const csp=(await readFile(resolve(dir,'_headers'),'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
const browser=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const exif=Buffer.from('ffe1002245786966000049492a0008000000010012010300010000000600000000000000','hex');
try {
 for(const width of wk?[390]:[320,390,1440]){
  const p=await browser.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:820},colorScheme:width===390?'dark':'light',acceptDownloads:true});
  const errors=[],outbound=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(u=>u.protocol==='https:'||u.protocol==='http:',route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin==='https://fonts.googleapis.com'&&u.pathname==='/css2'&&req.method()==='GET')return route.fulfill({status:200,contentType:'text/css',body:''});
   if(u.origin!==origin||req.method()!=='GET'||req.postData()){outbound.push(u.origin);return route.abort();}
   const file=u.pathname==='/'?'/index.html':u.pathname;
   if(!/^\/(?:index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(file))return route.fulfill({status:404});
   return route.fulfill({path:resolve(dir,'.'+file),headers:file==='/index.html'?{'content-security-policy':csp}:{}});
  });
  await p.goto(origin);
  const button=n=>p.getByRole('button',{name:n,exact:true});
  await button('模組中心').click();
  await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('圖片轉檔');
  await button('開啟圖片壓縮與縮尺寸').click();
  const dark=width===390;
  if(await p.locator('html').evaluate(el=>el.classList.contains('dark'))!==dark){
   await button(dark?'切換至深色專注考場模式':'切換至暖紙白日間模式').click();
  }
  assert.equal(await p.locator('html').evaluate(el=>el.classList.contains('dark')),dark);
  const input=p.getByLabel('選擇圖片',{exact:true}), size=p.getByLabel('最長邊',{exact:true});
  const dl=p.getByRole('link',{name:'下載 JPG',exact:true});
  const status=p.getByRole('status');
  const samples=await p.evaluate(()=>{
   const c=document.createElement('canvas');c.width=2400;c.height=1200;
   const ctx=c.getContext('2d');
   ctx.fillStyle='#b00020';ctx.fillRect(600,0,c.width-600,c.height);
   const patch=ctx.createImageData(1600,180);let seed=93224;
   for(let i=0;i<patch.data.length;i+=4){
    for(let j=0;j<3;j++){seed=(Math.imul(seed,1664525)+1013904223)|0;patch.data[i+j]=seed>>>24;}patch.data[i+3]=255;
   }
   ctx.putImageData(patch,600,900);
   const big=c.toDataURL('image/png').split(',')[1];
   c.width=40;c.height=20;const t=c.getContext('2d');t.fillStyle='#176644';t.fillRect(0,0,40,20);
   return [big,c.toDataURL('image/jpeg',.99).split(',')[1],c.toDataURL('image/png').split(',')[1]];
  });
  const png={name:'synthetic-only-alpha.png',mimeType:'image/png',buffer:Buffer.from(samples[0],'base64')};
  await input.setInputFiles(png);
  await size.selectOption('1280');
  await p.getByLabel('畫質',{exact:true}).selectOption('small');
  await button('產生 JPG').click();
  await status.filter({hasText:'已產生較小的 JPG'}).waitFor();
  const img=p.getByRole('img',{name:'輸出圖片預覽',exact:true});
  assert.deepEqual(await img.evaluate(async el=>{
   await el.decode();const c=document.createElement('canvas');c.width=el.naturalWidth;c.height=el.naturalHeight;
   const ctx=c.getContext('2d');ctx.drawImage(el,0,0);const rgba=ctx.getImageData(10,10,1,1).data;
   return [el.naturalWidth,el.naturalHeight,...Array.from(rgba)];
  }),[1280,640,255,255,255,255]);
  const [download]=await Promise.all([p.waitForEvent('download'),dl.click()]);
  assert.equal(download.suggestedFilename(),'kdl-image.jpg');
  const bytes=await readFile(await download.path());
  assert.ok(bytes.length<png.buffer.length&&bytes[0]===255&&bytes[1]===216);
  if(process.env.KDL_SCREENSHOT)await p.screenshot({path:process.env.KDL_SCREENSHOT,fullPage:true});
  await size.selectOption('keep');assert.equal(await dl.count(),0);
  const raw=Buffer.from(samples[1],'base64');
  await input.setInputFiles({name:'rotated.jpg',mimeType:'image/jpeg',buffer:Buffer.concat([raw.subarray(0,2),exif,raw.subarray(2)])});
  await button('產生 JPG').click();await img.waitFor();
  assert.deepEqual(await img.evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight];}),[20,40]);
  await input.setInputFiles({name:'tiny.png',mimeType:'image/png',buffer:Buffer.from(samples[2],'base64')});
  await button('產生 JPG').click();await dl.waitFor();
  const format=p.getByLabel('輸出格式',{exact:true});
  const controlStyle=await format.evaluate(el=>{
   const s=getComputedStyle(el);return [s.appearance,s.color,s.backgroundColor,s.colorScheme];
  });
  assert.deepEqual(controlStyle,width===390?['none','rgb(244, 244, 245)','rgb(18, 18, 20)','dark']:['none','rgb(24, 24, 27)','rgb(250, 249, 246)','light']);
  await format.selectOption('png');
  assert.equal(await dl.count(),0);
  assert.equal(await p.getByLabel('畫質',{exact:true}).count(),0);
  // JPG to PNG remains downloadable even if converting (not compressing) is the only benefit.
  await input.setInputFiles({name:'oriented.jpg',mimeType:'image/jpeg',buffer:Buffer.concat([raw.subarray(0,2),exif,raw.subarray(2)])});
  await button('產生 PNG').click();
  const pngLink=p.getByRole('link',{name:'下載 PNG',exact:true});
  await pngLink.waitFor();
  assert.deepEqual(await img.evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight];}),[20,40]);
  await input.setInputFiles(png);
  assert.equal(await pngLink.count(),0);
  await size.selectOption('1280');
  await button('產生 PNG').click();
  const [pngDownload]=await Promise.all([p.waitForEvent('download'),pngLink.click()]);
  assert.equal(pngDownload.suggestedFilename(),'kdl-image.png');
  const pngBytes=await readFile(await pngDownload.path());
  assert.deepEqual([...pngBytes.subarray(0,8)],[137,80,78,71,13,10,26,10]);
  assert.equal(pngBytes.readUInt32BE(16),1280);
  assert.equal(pngBytes.readUInt32BE(20),640);
  assert.deepEqual(await img.evaluate(async el=>{
   await el.decode();
   const c=document.createElement('canvas');c.width=el.naturalWidth;c.height=el.naturalHeight;
   const ctx=c.getContext('2d');ctx.drawImage(el,0,0);
   return [ctx.getImageData(10,10,1,1).data[3],ctx.getImageData(800,10,1,1).data[3]];
  }),[0,255]);
  if(process.env.KDL_EXPORT_DIR&&width===390){
   await pngDownload.saveAs(resolve(process.env.KDL_EXPORT_DIR,'synthetic-alpha.png'));
   await download.saveAs(resolve(process.env.KDL_EXPORT_DIR,'synthetic-white.jpg'));
  }
  if(process.env.KDL_PNG_SCREENSHOT)await p.screenshot({path:process.env.KDL_PNG_SCREENSHOT,fullPage:true,scale:'css'});
  await format.selectOption('jpg');
  assert.equal(await pngLink.count(),0);
  await input.setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('not an image')});
  await button('產生 JPG').click();await p.getByRole('alert').filter({hasText:'只支援有效'}).waitFor();
  assert.equal(await img.count(),0);
  await input.setInputFiles(png);
  await size.selectOption('1280');
  await p.evaluate(()=>{
   const old=File.prototype.arrayBuffer;
   File.prototype.arrayBuffer=function(){const f=this;return new Promise(r=>{window.continueEncode=()=>{File.prototype.arrayBuffer=old;r(old.call(f));};});};
  });
  await button('產生 JPG').click();
  await p.waitForFunction(()=>typeof window.continueEncode==='function');
  await button('取消').click();
  await status.filter({hasText:'已取消'}).waitFor();
  await p.evaluate(()=>window.continueEncode());
  assert.equal(await dl.count(),0);
  await button('產生 JPG').click();await dl.waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log(`PASS image compress ${wk?'WebKit':'Chromium'} ${width}: ${png.buffer.length} to ${bytes.length}, exact dimensions, transparency to white, EXIF, PNG download and alpha, format switching, invalid/cancel/retry, no upload`);
  await p.close();
 }
}finally{await browser.close();}
