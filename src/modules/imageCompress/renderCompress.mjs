import {inspectImage,LIMITS} from '../imagePdf/imagePdf.mjs';
import {MAX_BYTES,MAX_OUTPUT_BYTES,IMAGE_FORMATS,QUALITY_PRESETS,imageOutputSize} from './imageCompress.mjs';
export async function renderCompressedImage(file,preset,quality,signal,format='jpg'){
 if(!file.size||file.size>MAX_BYTES)throw new Error('請選擇 10 MiB 以內的 JPG 或 PNG。');
 if(!Object.hasOwn(IMAGE_FORMATS,format))throw new Error('請選擇輸出格式。');
 const outputType=IMAGE_FORMATS[format],png=format==='png';
 if(!png&&!Object.hasOwn(QUALITY_PRESETS,quality))throw new Error('請選擇輸出畫質。');
 const bytes=new Uint8Array(await file.arrayBuffer());signal.throwIfAborted();
 const {type}=inspectImage(bytes);
 const url=URL.createObjectURL(new Blob([bytes],{type}));
 const image=new Image();let canvas;
 try {
  await new Promise((resolve,reject)=>{
   const finish=(fn,data)=>{image.onload=image.onerror=null;signal.removeEventListener('abort',cancel);fn(data);};
   const cancel=()=>finish(reject,new DOMException('Canceled','AbortError'));
   if(signal.aborted){cancel();return;}
   signal.addEventListener('abort',cancel,{once:true});
   image.onload=()=>finish(resolve);
   image.onerror=()=>finish(reject,new Error('無法開啟這張圖片，請換檔再試。'));
   image.src=url;
  });
  signal.throwIfAborted();
  const original={width:image.naturalWidth,height:image.naturalHeight};
  if(original.width*original.height>LIMITS.imagePixels||Math.max(original.width,original.height)>LIMITS.side)throw new Error('圖片尺寸超出上限。');
  const size=imageOutputSize(original.width,original.height,preset);
  canvas=document.createElement('canvas');canvas.width=size.width;canvas.height=size.height;
  const ctx=canvas.getContext('2d',{alpha:png});
  if(!ctx)throw new Error('無法準備圖片，請試較小的尺寸。');
  if(!png){ctx.fillStyle='#fff';ctx.fillRect(0,0,size.width,size.height);}
  ctx.drawImage(image,0,0,size.width,size.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,outputType,png?undefined:QUALITY_PRESETS[quality]));
  signal.throwIfAborted();
  if(!blob||blob.type!==outputType||!blob.size)throw new Error('無法產生圖片，請試較小的尺寸。');
  if(blob.size>MAX_OUTPUT_BYTES)throw new Error('輸出圖片太大，請選較短的最長邊。');
  return {original,size,blob,sourceType:type};
 }finally{
  if(canvas){canvas.width=canvas.height=0;}
  image.removeAttribute('src');
  URL.revokeObjectURL(url);
 }
}
