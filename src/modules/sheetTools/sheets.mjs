import * as XLSX from 'xlsx';
import {verifyXlsxContainer,ZIP_LIMITS} from './zip.mjs';
export const SHEET_LIMITS=Object.freeze({bytes:ZIP_LIMITS.input,rows:10000,columns:200,cells:150000,field:32767,output:12*1024*1024});
const decoder=new TextDecoder('utf-8',{fatal:true}),encoder=new TextEncoder();
const bad=()=>new Error('CSV 格式錯誤。請使用逗號分隔的 UTF-8 CSV。');
const large=()=>new Error('每張表最多 10,000 列、200 欄、150,000 格。');
function fieldLength(s){if(s.length>SHEET_LIMITS.field)throw Error('一格超過 Excel 的 32,767 字限制。');return s;}
export function parseCsv(value){
 if(typeof value!=='string'||encoder.encode(value).length>SHEET_LIMITS.bytes)throw Error('CSV 檔案上限 4 MiB。');
 const text=value.replace(/^\uFEFF/,'');if(!text.length||text.includes('\0'))throw bad();
 const rows=[];let row=[],field='',state=0,cells=0,ended=false,columns=0;
 const append=()=>{if(row.length>=SHEET_LIMITS.columns||++cells>SHEET_LIMITS.cells)throw large();row.push(fieldLength(field));field='';state=0;};
 const next=()=>{append();if(rows.length>=SHEET_LIMITS.rows)throw large();columns=Math.max(columns,row.length);rows.push(row);row=[];};
 for(let i=0;i<text.length;i++){
  const c=text[i];ended=false;
  if(state===1){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else state=2;}else field+=c;}
  else if(c===',')append();
  else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;next();ended=true;}
  else if(c==='"'&&state===0){if(field)throw bad();state=1;}
  else if(state===2||c==='"')throw bad();
  else field+=c;
  if(field.length>SHEET_LIMITS.field)fieldLength(field);
 }
 if(state===1)throw bad();if(!ended)next();if(rows.length*columns>SHEET_LIMITS.cells)throw large();
 return rows;
}
export function csvToXlsx(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length>SHEET_LIMITS.bytes)throw Error('CSV 檔案上限 4 MiB。');
 let raw;try{raw=decoder.decode(bytes);}catch{throw bad();}
 const rows=parseCsv(raw),book=XLSX.utils.book_new();
 // Set text explicitly: a CSV formula-like input must stay text in XLSX.
 const sheet=XLSX.utils.aoa_to_sheet(rows.map(r=>r.map(v=>({t:'s',v}))));
 XLSX.utils.book_append_sheet(book,sheet,'工作表1');
 const result=new Uint8Array(XLSX.write(book,{bookType:'xlsx',type:'array',compression:true}));
 if(result.length>SHEET_LIMITS.bytes)throw Error('轉出的 Excel 檔案太大，請拆成較小的 CSV。');
 return result;
}
export async function inspectXlsx(bytes){
 const zip=await verifyXlsxContainer(bytes);
 return XLSX.read(zip,{type:'array',bookSheets:true}).SheetNames;
}
export function guardCsvValue(value){
 const s=fieldLength(String(value??''));
 return /^[\s\u200b-\u200f\u2060]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(s)?`'${s}`:s;
}
function csvCell(cell){
 const s=!cell?'':cell.t==='n'&&typeof cell.v==='number'&&Number.isFinite(cell.v)?String(cell.v):guardCsvValue(cell.v);
 return `"${s.replaceAll('"','""')}"`;
}
export async function xlsxToCsv(bytes,name){
 if(typeof name!=='string'||!name.length)throw Error('請選擇工作表。');
 const zip=await verifyXlsxContainer(bytes);
 const book=XLSX.read(zip,{type:'array',sheets:[name],sheetRows:SHEET_LIMITS.rows+1,cellFormula:false,cellHTML:false,cellText:false,cellStyles:false});
 const sheet=Object.hasOwn(book.Sheets,name)?book.Sheets[name]:null;
 if(!sheet)throw Error('找不到工作表。');
 const ref=sheet['!fullref']||sheet['!ref'];if(!ref)return encoder.encode('\uFEFF');
 if(!/^[A-Z]+[1-9]\d*(?::[A-Z]+[1-9]\d*)?$/.test(ref))throw large();
 const {s,e}=XLSX.utils.decode_range(ref);
 if(e.r>=SHEET_LIMITS.rows||e.c>=SHEET_LIMITS.columns||s.r>e.r||s.c>e.c||(e.r+1)*(e.c+1)>SHEET_LIMITS.cells)throw large();
 const chunks=[encoder.encode('\uFEFF')];let length=3;
 for(let r=0;r<=e.r;r++){
  const row=[];for(let c=0;c<=e.c;c++)row.push(csvCell(sheet[XLSX.utils.encode_cell({r,c})]));
  const buf=encoder.encode(`${row.join(',')}\r\n`);length+=buf.length;
  if(length>SHEET_LIMITS.output)throw Error('轉出的 CSV 太大，請拆成較小的工作表。');
  chunks.push(buf);
 }
 const out=new Uint8Array(length);let cursor=0;for(const buf of chunks){out.set(buf,cursor);cursor+=buf.length;}
 return out;
}
