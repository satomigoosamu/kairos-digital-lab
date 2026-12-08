export const ZIP_LIMITS=Object.freeze({input:4*1024*1024,expanded:16*1024*1024,entries:160});
const fail=()=>{throw Error('無法讀取這個 XLSX。請另存為未加密、不含巨集及外部連結的 XLSX。');};
const limit=()=>{throw Error('Excel 解壓後太大，請拆成較小的檔案。');};
const decoder=new TextDecoder('utf-8',{fatal:true});
const view=(a)=>new DataView(a.buffer,a.byteOffset,a.byteLength);
const table=Uint32Array.from({length:256},(_,n)=>{
 for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
 return n;
});
function checksum(bytes){let c=0xffffffff;for(const b of bytes)c=(c>>>8)^table[(c^b)&255];return (c^0xffffffff)>>>0;}
async function unpack(bytes,method,size){
 if(method===0){if(bytes.length!==size)fail();return bytes;}
 let stream;
 try{stream=new DecompressionStream('deflate-raw');}catch{throw Error('這個瀏覽器不支援解壓 Excel，請換用新版瀏覽器。');}
 const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader(), out=new Uint8Array(size);
 let used=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;if(used+value.length>size){await reader.cancel();limit();}out.set(value,used);used+=value.length;}}
 finally{reader.releaseLock();}
 if(used!==size)fail();
 return out;
}
// Repack verified contents as an uncompressed, minimal archive before the spreadsheet parser sees them.
function store(entries){
 const size=entries.reduce((sum,e)=>sum+76+2*e.nameBytes.length+e.data.length,22);
 const out=new Uint8Array(size),v=view(out),w16=(p,x)=>v.setUint16(p,x,true),w32=(p,x)=>v.setUint32(p,x,true);
 let p=0;
 for(const e of entries){
  e.offset=p;w32(p,0x04034b50);w16(p+4,20);w32(p+14,e.crc);w32(p+18,e.data.length);w32(p+22,e.data.length);w16(p+26,e.nameBytes.length);
  out.set(e.nameBytes,p+30);p+=30+e.nameBytes.length;out.set(e.data,p);p+=e.data.length;
 }
 const central=p;
 for(const e of entries){
  w32(p,0x02014b50);w16(p+4,20);w16(p+6,20);w32(p+16,e.crc);w32(p+20,e.data.length);w32(p+24,e.data.length);w16(p+28,e.nameBytes.length);w32(p+42,e.offset);
  out.set(e.nameBytes,p+46);p+=46+e.nameBytes.length;
 }
 w32(p,0x06054b50);w16(p+8,entries.length);w16(p+10,entries.length);w32(p+12,p-central);w32(p+16,central);
 return out;
}
export async function verifyXlsxContainer(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length>ZIP_LIMITS.input)throw Error('Excel 檔案上限為 4 MiB。');
 if(bytes.length<22)fail();
 const v=view(bytes),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true),floor=Math.max(0,bytes.length-65557);
 let end=bytes.length-22;
 for(;end>=floor;end--)if(u32(end)===0x06054b50&&end+22+u16(end+20)===bytes.length)break;
 if(end<floor||u16(end+4)||u16(end+6))fail();
 const n=u16(end+10),start=u32(end+16);
 if(!n||n>ZIP_LIMITS.entries||u16(end+8)!==n||start+u32(end+12)!==end||start>=end)fail();
 const entries=[],names=new Set();let p=start,total=0;
 for(let i=0;i<n;i++){
  if(p+46>end||u32(p)!==0x02014b50)fail();
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),packed=u32(p+20),size=u32(p+24),nl=u16(p+28),
   next=p+46+nl+u16(p+30)+u16(p+32),local=u32(p+42);
  if(flags&~0x080e||(method!==0&&method!==8)||u16(p+34)||!nl||nl>240||next>end||local+30>start||u32(local)!==0x04034b50||u16(local+6)!==flags||u16(local+8)!==method||u16(local+26)!==nl)fail();
  const nameBytes=bytes.slice(p+46,p+46+nl),name=decoder.decode(nameBytes),lower=name.toLowerCase();
  const from=local+30+nl+u16(local+28),to=from+packed;
  if(to>start||!nameBytes.every((b,j)=>b===bytes[local+30+j])||!/^[-a-z0-9_.\[\]/]+$/i.test(name)||name.startsWith('/')||name.split('/').some((x,j,a)=>x==='.'||x==='..'||(!x&&j!==a.length-1))||names.has(lower))fail();
  if(/(vbaproject|vbadata|macrosheet|activex|oleobject|externallink|embeddings|encryptedpackage|encryptioninfo)/i.test(name))fail();
  names.add(lower);
  let localEnd=to;
  if(flags&8){
   if(localEnd+12>start)fail();
   if(u32(localEnd)===0x08074b50)localEnd+=4;
   if(localEnd+12>start||u32(localEnd)!==crc||u32(localEnd+4)!==packed||u32(localEnd+8)!==size)fail();
   localEnd+=12;
  }else if(u32(local+14)!==crc||u32(local+18)!==packed||u32(local+22)!==size)fail();
  total+=size;if(total>ZIP_LIMITS.expanded)limit();
  entries.push({name,nameBytes,crc,local,localEnd,from,to,method,size});p=next;
 }
 const byLocal=[...entries].sort((a,b)=>a.local-b.local);
 if(p!==end||byLocal[0].local!==0||byLocal.some((e,i)=>e.localEnd!==(byLocal[i+1]?.local??start)))fail();
 if(!names.has('[content_types].xml')||!names.has('xl/workbook.xml')||!names.has('_rels/.rels'))fail();
 let typesOK=false;
 for(const e of entries){
  e.data=await unpack(bytes.subarray(e.from,e.to),e.method,e.size);
  if(checksum(e.data)!==e.crc)fail();
  if(/\.(xml|rels)$/i.test(e.name)){
   const xml=decoder.decode(e.data);
   if((/\.rels$/i.test(e.name)||e.name==='[Content_Types].xml')&&/&#(?:\d+|x[0-9a-f]+);/i.test(xml))fail();
   if(/<!DOCTYPE|<!ENTITY|TargetMode\s*=\s*['"]External['"]/i.test(xml))fail();
   if(e.name==='[Content_Types].xml'){
    const overrides=xml.match(/<Override\b[^>]*>/gi)??[];
    if(overrides.some(tag=>/macroEnabled|macroSheet|vbaProject/i.test(tag)))fail();
    const main=overrides.filter(tag=>/\bPartName\s*=\s*(['"])\/xl\/workbook\.xml\1/i.test(tag));
    typesOK=main.length===1&&/\bContentType\s*=\s*(['"])application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet\.main\+xml\1/i.test(main[0]);
   }
  }
 }
 if(!typesOK)fail();
 return store(entries);
}
