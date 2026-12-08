import { OPS } from 'pdfjs-dist';
import { PDFDocument } from 'pdf-lib';
import { openRasterDocument, rasterPdfPage } from '../pdfImage/rasterPdfPage.js';
import { PdfRasterError } from '../pdfImage/pdfRasterLimits.mjs';
import { QUALITIES, compressionResult, validateCompressionPageCount, validateScanMetadata } from './compressRules.mjs';

const imageOps = new Set([OPS.paintImageXObject, OPS.paintImageXObjectRepeat, OPS.paintInlineImageXObject, OPS.paintInlineImageXObjectGroup]);

export async function compressScan(file,quality,signal,onProgress) {
  if (!Object.hasOwn(QUALITIES,quality)) throw new PdfRasterError('請選擇壓縮程度。');
  const { pdf,close } = await openRasterDocument(file,signal);
  signal.addEventListener('abort',close,{once:true});
  try {
    signal.throwIfAborted();
    validateCompressionPageCount(pdf.numPages);
    const [meta,outline,attachments,config,hasActions] = await Promise.all([
      pdf.getMetadata(),pdf.getOutline(),pdf.getAttachments(),pdf.getOptionalContentConfig(),pdf.hasJSActions(),
    ]);
    validateScanMetadata({info:meta.info,outline,attachments,layers:config.getGroups(),hasActions});
    const pages=[];
    let hasImage=false;
    for(let n=1;n<=pdf.numPages;n++){
      signal.throwIfAborted();
      onProgress('檢查',n,pdf.numPages);
      const page=await pdf.getPage(n);
      try {
        const [text,annotations]=await Promise.all([page.getTextContent(),page.getAnnotations()]);
        if (text.items.some(item=>typeof item.str==='string' && item.str.trim())) {
          throw new PdfRasterError(`第 ${n} 頁有可選取文字。為保留文字，不會壓縮這份 PDF。`);
        }
        if (annotations.length) throw new PdfRasterError(`第 ${n} 頁有連結、表單或註解。請保留原檔。`);
        const ops=await page.getOperatorList();
        hasImage ||= ops.fnArray.some(op=>imageOps.has(op));
        const {width,height}=page.getViewport({scale:1});
        pages.push([width,height]);
      } finally { page.cleanup(); }
    }
    if (!hasImage) throw new PdfRasterError('找不到掃描圖片。這個工具目前只壓縮掃描版 PDF。');
    const next=await PDFDocument.create({updateMetadata:false});
    let nextBytes=0;
    for(const [index,[width,height]] of pages.entries()){
      signal.throwIfAborted();
      onProgress('壓縮',index+1,pages.length);
      const {blob}=await rasterPdfPage(pdf,index+1,'jpg',signal,{jpegQuality:QUALITIES[quality]});
      const data=await blob.arrayBuffer();
      signal.throwIfAborted();
      const image=await next.embedJpg(data);
      const page=next.addPage([width,height]);
      page.drawImage(image,{x:0,y:0,width,height});
      // Bound the accumulated output and stop if final PDF cannot be smaller.
      if ((nextBytes+=blob.size) >= file.size) return {smaller:false,pageCount:pages.length};
    }
    const bytes=await next.save({useObjectStreams:true,addDefaultPage:false,updateFieldAppearances:false});
    signal.throwIfAborted();
    const size=compressionResult(file.size,bytes.byteLength);
    return {...size,bytes:size.smaller?bytes:null,pageCount:pages.length};
  } finally {
    signal.removeEventListener('abort',close);
    await close();
  }
}
