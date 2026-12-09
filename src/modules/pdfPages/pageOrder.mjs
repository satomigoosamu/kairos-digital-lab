import {PdfPagesError,validatePageCount} from './pdfPages.mjs';
export const originalPageOrder=count=>Array.from({length:count},(_,i)=>i+1);

export function reorderIndices(order,count){
 validatePageCount(count);
 if(!Array.isArray(order)||order.length!==count||new Set(order).size!==count||
    Array.from(order).some(n=>!Number.isInteger(n)||n<1||n>count)){
  throw new PdfPagesError('原檔的每頁都要剛好出現一次。請重新排頁。');
 }
 return order.map(n=>n-1);
}

export function moveOriginalPage(order,page,position){
 reorderIndices(order,order.length);
 const from=order.indexOf(page);
 if(from<0)throw new PdfPagesError('找不到這個原檔頁碼。');
 if(!Number.isInteger(position)||position<1||position>order.length)throw new PdfPagesError('找不到要移到的位置。');
 const next=[...order];
 next.splice(from,1);
 next.splice(position-1,0,page);
 return next;
}
