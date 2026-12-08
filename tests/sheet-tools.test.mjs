import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {csvToXlsx,inspectXlsx,xlsxToCsv,parseCsv,guardCsvValue,SHEET_LIMITS} from '../src/modules/sheetTools/sheets.mjs';
import {verifyXlsxContainer,ZIP_LIMITS} from '../src/modules/sheetTools/zip.mjs';
const en=t=>new TextEncoder().encode(t), de=t=>new TextDecoder().decode(t);
function workbook(compression=true,bookType='xlsx'){
 const wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['其他',999]]),'不匯出');
 const sh=XLSX.utils.aoa_to_sheet([['001','@SUM(A1)','夜班'],['中文,日文','他說"好"','A\nB'],[-1,1,2]]);sh.C3={t:'n',v:2,f:'B3+B3'};
 XLSX.utils.book_append_sheet(wb,sh,'繁體中文');
 return new Uint8Array(XLSX.write(wb,{type:'array',bookType,compression}));
}
test('CSV keeps quoting and multiline boundaries and rejects malformed input',()=>{
 assert.deepEqual(parseCsv('\uFEFFa,b,,c\r\n"line\r\nnext","a""b",,\r\n'),[['a','b','','c'],['line\r\nnext','a"b','','']]);
 for(const s of ['"unfinished','"a"a','a"b','a\0b',','.repeat(SHEET_LIMITS.columns)])assert.throws(()=>parseCsv(s));
});
test('CSV→XLSX text, leading zeros, and safe round-trip',async()=>{
 const x=csvToXlsx(en('001,=1+1,中文,2026-02-01\n"a,b","多\n行",,"a""b"')), sh=XLSX.read(x).Sheets['工作表1'];
 assert.equal(sh.A1.v,'001');assert.equal(sh.A1.t,'s');assert.equal(sh.B1.v,'=1+1');assert.equal(sh.B1.f,undefined);
 assert.deepEqual(await inspectXlsx(x),['工作表1']);
 const c=await xlsxToCsv(x,'工作表1');assert.deepEqual([...c.slice(0,3)],[0xef,0xbb,0xbf]);
 assert.deepEqual(parseCsv(de(c)),[['001',"'=1+1",'中文','2026-02-01'],['a,b','多\n行','','a"b']]);
});
test('XLSX→CSV chooses only one sheet and exports cached values with safe text',async()=>{
 const b=workbook();assert.deepEqual(await inspectXlsx(b),['不匯出','繁體中文']);
 assert.deepEqual(parseCsv(de(await xlsxToCsv(b,'繁體中文'))),[['001',"'@SUM(A1)",'夜班'],['中文,日文','他說"好"','A\nB'],['-1','1','2']]);
 await assert.rejects(xlsxToCsv(b,'missing'));assert.equal(guardCsvValue(' \t＝1+1'),"' \t＝1+1");
});
test('wrong formats, macros, bad CRC, and oversize expanded data rejected',async()=>{
 await assert.rejects(verifyXlsxContainer(en('not XLSX')));
 await assert.rejects(verifyXlsxContainer(workbook(false,'xlsm')));
 await assert.rejects(verifyXlsxContainer(workbook(false).slice(0,-8)));
 const z=workbook(false), v=new DataView(z.buffer), end=z.length-22, central=v.getUint32(end+16,true), local=v.getUint32(central+42,true);
 v.setUint32(central+24,ZIP_LIMITS.expanded+1,true);v.setUint32(local+22,ZIP_LIMITS.expanded+1,true);
 await assert.rejects(verifyXlsxContainer(z),/解壓後太大/);
 const corrupt=workbook(false), u=new DataView(corrupt.buffer);corrupt[30+u.getUint16(26,true)+u.getUint16(28,true)]^=1;
 await assert.rejects(verifyXlsxContainer(corrupt));
});
