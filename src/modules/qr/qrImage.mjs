export const FILE_LIMIT = 10 * 1024 * 1024;
const PIXEL_LIMIT = 16_000_000;
const SIDE_LIMIT = 8192;
export const SCAN_SIDE = 1600;

function bounds(type,width,height){
  if(!width||!height||width>SIDE_LIMIT||height>SIDE_LIMIT||width*height>PIXEL_LIMIT)
    throw new Error('圖片解析度太高，請先裁下 QR Code 或縮小圖片。');
  return {type,width,height};
}

export function inspectQrImage(bytes){
  if(!bytes.length||bytes.length>FILE_LIMIT)throw new Error('請選擇 10 MiB 以內的圖片。');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(bytes.length>=33 && [137,80,78,71,13,10,26,10].every((b,i)=>b===bytes[i]) && view.getUint32(8)===13 && view.getUint32(12)===0x49484452){
    const result=bounds('image/png',view.getUint32(16),view.getUint32(20));
    let p=8,done=false;
    while(p+12<=bytes.length){
      const n=view.getUint32(p), kind=view.getUint32(p+4);
      if(n>bytes.length-p-12)break;
      if(kind===0x6163544c)throw new Error('不支援動態 PNG，請用靜態截圖。');
      p+=n+12;
      if(kind===0x49454e44){done=true;break;}
    }
    if(done)return result;
  }else if(bytes[0]===255&&bytes[1]===216){
    let p=2;
    const sof=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
    while(p+4<bytes.length&&bytes[p++]===255){
      while(p<bytes.length&&bytes[p]===255)p++;
      if(p+3>=bytes.length)break;
      const marker=bytes[p++];
      if(marker===0xda||marker===0xd9)break;
      const n=view.getUint16(p);
      if(n<2||p+n>bytes.length)break;
      if(sof.has(marker)&&n>=8)return bounds('image/jpeg',view.getUint16(p+5),view.getUint16(p+3));
      p+=n;
    }
  }
  throw new Error('無法讀取這張圖片。請選擇有效的 PNG 或 JPG。');
}

export function scanSize(width,height){
  bounds('',width,height);
  const scale=Math.min(1,SCAN_SIDE/Math.max(width,height));
  return [Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale))];
}
