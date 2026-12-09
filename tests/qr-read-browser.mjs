import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium,webkit,devices} from 'playwright';
import {createQr,imageGeometry} from '../src/modules/qr/qrTools.mjs';

const wk=process.env.KDL_WEBKIT==='1';
const origin='https://kdl-qr.test',staticDir=process.env.KDL_STATIC_DIR||'dist';
const csp=(await readFile(resolve(staticDir,'_headers'),'utf8')).match(/^\s*Content-Security-Policy:[ \t]*(.+)$/mi)[1].trim();
const browser=await (wk?webkit:chromium).launch({headless:true,...(!wk&&process.env.BROWSER_EXE?{executablePath:process.env.BROWSER_EXE}:{})});
const plain='掃描測試：台灣繁體中文 🙂';
const href='https://example.invalid/qr-synthetic-no-open?x=%3Ctest%3E';
const literal='<b>原樣顯示</b>';
try{
 for(const width of wk?[390]:[320,390,1440]){
  const p=await browser.newPage({...(wk?devices['iPhone 13']:{}),viewport:{width,height:820},colorScheme:width===390?'dark':'light'});
  const outside=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:s=>window.deny?Promise.reject(new Error('denied')):Promise.resolve(window.qrCopied=s)}}));
  await p.route(url=>url.protocol==='https:'||url.protocol==='http:',route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin==='https://fonts.googleapis.com'&&url.pathname==='/css2'&&req.method()==='GET')return route.fulfill({status:200,contentType:'text/css',body:''});
   if(url.origin!==origin||req.method()!=='GET'||req.postData()){outside.push(url.origin);return route.abort();}
   const file=url.pathname==='/'?'/index.html':url.pathname;
   if(!/^\/(?:index\.html|assets\/[\w.-]+|brand\/[\w.-]+)$/.test(file))return route.fulfill({status:404});
   return route.fulfill({path:resolve(staticDir,'.'+file),headers:file==='/index.html'?{'content-security-policy':csp}:{}});
  });
  await p.goto(origin);
  const btn=n=>p.getByRole('button',{name:n,exact:true});
  await btn('模組中心').click();await p.getByRole('searchbox',{name:'搜尋工具',exact:true}).fill('二維碼');
  await btn('開啟QR Code 產生器').click();
  await p.getByRole('heading',{name:'QR Code 產生器'}).waitFor();
  await btn('讀取圖片').click();
  const input=p.getByLabel('選擇 QR Code 圖片'),out=p.getByLabel('QR Code 內容'),alert=p.getByRole('alert');
  async function fixture(text,type='image/png',inverse=false){
   const qr=text?imageGeometry(createQr(text)):null;
   const data=await p.evaluate(({qr,type,inverse})=>{
    const c=document.createElement('canvas');c.width=c.height=456;const ctx=c.getContext('2d');
    ctx.fillStyle=inverse?'#000':'#fff';ctx.fillRect(0,0,456,456);
    if(qr){
      ctx.fillStyle=inverse?'#fff':'#000';
      const scale=Math.floor(456/qr.size);
      ctx.scale(scale,scale);ctx.fill(new Path2D(qr.path));
    }
    return c.toDataURL(type,.92).split(',')[1];
   },{qr,type,inverse});
   return {name:'synthetic-qr-canary.'+(type==='image/jpeg'?'jpg':'png'),mimeType:type,buffer:Buffer.from(data,'base64')};
  }
  await p.evaluate(()=>{
    const old=File.prototype.arrayBuffer;
    File.prototype.arrayBuffer=function(){
      if(this.name!=='slow.png')return old.call(this);
      const file=this;
      return new Promise(resolve=>{window.finishQrRead=()=>resolve(old.call(file));});
    };
  });
  const slow=await fixture(plain);slow.name='slow.png';
  await input.setInputFiles(slow);
  await p.waitForFunction(()=>typeof window.finishQrRead==='function');
  await btn('取消讀取').click();
  await p.getByRole('status',{name:'讀取進度'}).filter({hasText:'已取消'}).waitFor();
  assert.ok(await input.evaluate(el=>el===document.activeElement));
  await input.setInputFiles(await fixture(href));
  await p.waitForFunction(v=>document.querySelector('textarea')?.value===v,href);
  await p.evaluate(()=>window.finishQrRead());
  await input.setInputFiles(await fixture(plain));
  await out.waitFor();
  assert.equal(await out.inputValue(),plain);
  await btn('複製文字').click();await p.getByRole('status',{name:'讀取進度'}).filter({hasText:'已複製文字'}).waitFor();
  assert.equal(await p.evaluate(()=>window.qrCopied),plain);
  await p.evaluate(()=>window.deny=true);await btn('複製文字').click();
  await p.getByRole('status',{name:'讀取進度'}).filter({hasText:'文字已選取'}).waitFor();
  assert.equal(await out.evaluate(e=>e.selectionEnd),plain.length);
  await input.setInputFiles(await fixture(href,'image/jpeg'));
  await p.waitForFunction(v=>document.querySelector('textarea')?.value===v,href);
  assert.equal(p.url(),origin+'/');assert.equal(await p.getByRole('link',{name:href,exact:true}).count(),0);
  await input.setInputFiles(await fixture(literal,'image/png',true));
  await p.waitForFunction(v=>document.querySelector('textarea')?.value===v,literal);
  assert.equal(await p.locator('b').filter({hasText:'原樣顯示'}).count(),0);
  if(process.env.KDL_SCREENSHOT)await p.screenshot({path:process.env.KDL_SCREENSHOT,fullPage:true});
  await input.setInputFiles(await fixture(null));
  await alert.filter({hasText:'沒找到 QR Code'}).waitFor();assert.equal(await out.count(),0);
  await input.setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('not an image')});
  await alert.filter({hasText:'無法讀取'}).waitFor();assert.equal(await out.count(),0);
  const huge=await fixture(plain);huge.buffer.writeUInt32BE(9000,16);
  await input.setInputFiles(huge);await alert.filter({hasText:'解析度太高'}).waitFor();
  await input.setInputFiles({name:'large.png',mimeType:'image/png',buffer:Buffer.alloc(10*1024*1024+1)});
  await alert.filter({hasText:'10 MiB'}).waitFor();
  await btn('產生').click();await btn('讀取圖片').click();await input.waitFor();
  assert.equal(await out.count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.ok(!JSON.stringify(await p.evaluate(()=>({...localStorage,...sessionStorage}))).includes(plain));
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log(`PASS QR reader ${wk?'WebKit':'Chromium'} ${width}: PNG CJK, JPEG URL inert, inverted/literal QR, copy/reject, invalid input and limits, no network or storage of QR text`);
  await p.close();
 }
}finally{await browser.close();}
