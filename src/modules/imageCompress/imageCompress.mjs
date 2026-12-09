export const MAX_BYTES=10*1024*1024;
export const MAX_OUTPUT_BYTES=24*1024*1024;
export const IMAGE_FORMATS=Object.freeze({jpg:'image/jpeg',png:'image/png'});
export function imageResult(sourceType,outputType,inputBytes,outputBytes,resized){
 const smaller=outputBytes<inputBytes,converted=sourceType!==outputType;
 return {smaller,converted,usable:smaller||converted||resized};
}
export const SIZE_PRESETS=Object.freeze({'2048':2048,'1280':1280, keep:0});
export const QUALITY_PRESETS=Object.freeze({standard:.86,small:.65});
const MAX_OUTPUT_PIXELS=12_000_000;

export function imageOutputSize(width,height,preset){
 if(!Object.hasOwn(SIZE_PRESETS,preset)||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1)throw new Error('無法取得圖片尺寸。');
 const max=SIZE_PRESETS[preset];
 const scale=max?Math.min(1,max/Math.max(width,height)):1;
 const w=Math.max(1,Math.round(width*scale)), h=Math.max(1,Math.round(height*scale));
 if(w*h>MAX_OUTPUT_PIXELS||Math.max(w,h)>4096)throw new Error('原尺寸太大，請改選 2048 或 1280 像素。');
 return {width:w,height:h,changed:w!==width||h!==height};
}
export function fileSize(bytes){
 return bytes<1024 ? `${bytes} B` : bytes<1024*1024 ? `${(bytes/1024).toFixed(1)} KiB` : `${(bytes/1024/1024).toFixed(2)} MiB`;
}
