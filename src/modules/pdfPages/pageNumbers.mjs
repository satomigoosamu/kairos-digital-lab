import {degrees,PDFName,PDFNumber,rgb} from 'pdf-lib';
import {PdfPagesError,rotateAngle,validatePageCount} from './pdfPages.mjs';

const fontSize=10, padding=3, baseline=14;

export function numberingStart(input,count){
 validatePageCount(count);
 const text=typeof input==='string'&&input.length<=16?input.normalize('NFKC').trim():'';
 const number=/^\d{1,4}$/u.test(text)?Number(text):0;
 if(number<1||number+count-1>9999)throw new PdfPagesError('頁碼須在 1 到 9999 之間。請調整起始頁碼。');
 return number;
}

export function numberingFrame(media,crop,rotation,textWidth){
 const left=Math.max(media.x,crop.x),bottom=Math.max(media.y,crop.y);
 const width=Math.min(media.x+media.width,crop.x+crop.width)-left;
 const height=Math.min(media.y+media.height,crop.y+crop.height)-bottom;
 if(![left,bottom,width,height,textWidth].every(Number.isFinite)||width<=0||height<=0)throw new PdfPagesError('其中一頁的可見範圍有誤，無法加頁碼。');
 const angle=rotateAngle(rotation,0),turned=angle===90||angle===270;
 const visibleWidth=turned?height:width, visibleHeight=turned?width:height;
 if(textWidth<=0||visibleWidth<textWidth+2*padding+12||visibleHeight<baseline+fontSize+padding+6)throw new PdfPagesError('其中一頁太小，底部放不下頁碼。');
 const x=(visibleWidth-textWidth)/2,y=baseline;
 // PDF /Rotate is clockwise. Map the viewer's centered baseline into page coordinates.
 if(angle===90)return {x:left+width-y,y:bottom+x,angle};
 if(angle===180)return {x:left+width-x,y:bottom+height-y,angle};
 if(angle===270)return {x:left+y,y:bottom+height-x,angle};
 return {x:left+x,y:bottom+y,angle};
}

export function drawPageNumber(page,font,number){
 const scale=page.node.lookup(PDFName.of('UserUnit'));
 if(scale!==undefined&&(!(scale instanceof PDFNumber)||scale.asNumber()!==1))throw new PdfPagesError('其中一頁使用特殊縮放，無法安全加頁碼。');
 const text=String(number),width=font.widthOfTextAtSize(text,fontSize);
 const {x,y,angle}=numberingFrame(page.getMediaBox(),page.getCropBox(),page.getRotation().angle,width);
 const [dx,dy]=[[1,0],[0,1],[-1,0],[0,-1]][angle/90];
 const rotate=degrees(angle);
 page.drawRectangle({x:x+padding*(dy-dx),y:y-padding*(dy+dx),width:width+2*padding,height:fontSize+2*padding,rotate,color:rgb(1,1,1),opacity:.94});
 page.drawText(text,{x,y,rotate,font,size:fontSize,color:rgb(.11,.11,.11)});
}
