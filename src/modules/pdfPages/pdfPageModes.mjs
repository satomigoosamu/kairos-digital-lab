// Exact aliases: plain “PDF” and multi-action searches keep the standard organizer entrance.
export const PDF_PAGE_MODES = Object.freeze([
 ['merge','合併 PDF',['pdf合併','合併pdf','mergepdf']],
 ['extract','擷取頁面',['擷取頁面','pdf擷取','pdf擷取頁面','擷取pdf','pdf抽頁','pdf拆分','pdf分割','splitpdf']],
 ['rotate','旋轉頁面',['旋轉頁面','pdf旋轉','旋轉pdf','pdf轉正','rotatepdf']],
 ['delete','刪除頁面',['刪除頁面','刪頁','pdf刪頁','pdf刪除','pdf刪除頁面']],
 ['number','加頁碼',['加頁碼','pdf加頁碼','pdf頁碼']],
 ['reorder','重排頁面',['重排頁面','頁面重排','pdf重排','pdf重排頁面','pdf頁面排序']],
]);
export function pdfModeForSearch(value){
 if(typeof value!=='string')return null;
 const key=value.normalize('NFKC').toLowerCase().replace(/\s+/gu,'');
 const entry=PDF_PAGE_MODES.find(([, ,aliases])=>aliases.includes(key));
 return entry?{id:entry[0],label:entry[1]}:null;
}
export function initialPdfMode(mode){
 return PDF_PAGE_MODES.some(([id])=>id===mode)?mode:'merge';
}
