import test from 'node:test';
import assert from 'node:assert/strict';
import { PDF_PAGE_LIMITS, pagesAfterDeletion, parsePdfRanges, validatePdfBatch } from '../src/modules/pdfPages/pdfPages.mjs';

test('ranges use explicit order and support Chinese commas', () => {
  assert.deepEqual(parsePdfRanges('5, 1 - 3，6', 6), [4, 0, 1, 2, 5]);
});

test('rejects duplicate, reversed, out of range, and invalid pages', () => {
  assert.throws(() => parsePdfRanges('1-3, 2', 6), /第 2 頁重複/);
  assert.throws(() => parsePdfRanges('3-1', 6), /起始頁/);
  assert.throws(() => parsePdfRanges('7', 6), /不可超過/);
  for (const range of ['0', '1,,2', '-2', '1-2-3', '1e2', '1,', '1\n2', '']) {
    assert.throws(() => parsePdfRanges(range, 6));
  }
  assert.throws(() => parsePdfRanges('100', 101), /100 頁/);
});

test('validates input count, PDF extension, file and total size', () => {
  const file = (size = 1, name = 'ok.PDF') => ({ name, size });
  assert.doesNotThrow(() => validatePdfBatch([file(PDF_PAGE_LIMITS.fileBytes), file()], 'merge'));
  assert.throws(() => validatePdfBatch([file()], 'merge'), /至少兩份/);
  assert.throws(() => validatePdfBatch([file(), file()], 'extract'), /一份/);
  assert.throws(() => validatePdfBatch(Array.from({ length: 7 }, () => file()), 'merge'), /最多處理 6/);
  assert.throws(() => validatePdfBatch([file(0)], 'extract'), /非空/);
  assert.throws(() => validatePdfBatch([file(1, 'fake.txt')], 'extract'), /PDF/);
  assert.throws(() => validatePdfBatch([file(PDF_PAGE_LIMITS.fileBytes + 1)], 'extract'), /10 MiB/);
  assert.throws(() => validatePdfBatch([file(9 * 2**20), file(9 * 2**20), file(9 * 2**20)], 'merge'), /24 MiB/);
});

import { degrees, decodePDFRawStream, PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFString } from 'pdf-lib';
import { processPdfPages } from '../src/modules/pdfPages/processPdfPages.mjs';

async function makePdf(widths, { interactive = false, encrypted = false } = {}) {
  const pdf = await PDFDocument.create({ updateMetadata: false });
  for (const width of widths) {
    const page = pdf.addPage([width, 360]);
    page.drawText('Vector fixture', { x: 10, y: 30, size: 12 });
  }
  if (interactive) {
    const page = pdf.getPage(0);
    const action = pdf.context.register(pdf.context.obj({
      S: PDFName.of('URI'), URI: PDFString.of('https://example.invalid/synthetic-link'),
    }));
    const annotation = pdf.context.register(pdf.context.obj({
      Type: PDFName.of('Annot'), Subtype: PDFName.of('Link'), Rect: [0, 0, 10, 10], A: action,
    }));
    page.node.set(PDFName.of('Annots'), pdf.context.obj([annotation]));
    page.node.set(PDFName.of('AA'), pdf.context.obj({ O: action }));
    pdf.catalog.set(PDFName.of('OpenAction'), action);
    pdf.addJavaScript('test', '/* Fixture only; never executed. */');
  }
  if (encrypted) {
    // Synthetic encryption marker tests rejection, not password recovery or PDF decryption.
    pdf.context.trailerInfo.Encrypt = pdf.context.register(pdf.context.obj({ Filter: PDFName.of('Standard') }));
  }
  return new File([await pdf.save()], 'fixture.pdf', { type: 'application/pdf' });
}

test('merges vector content in requested file order and extracts selected pages in given order', async () => {
  const first = await makePdf([300, 301, 302]);
  const second = await makePdf([400, 401]);
  const merged = await processPdfPages([second, first], { mode: 'merge' });
  assert.equal(merged.pageCount, 5);
  const document = await PDFDocument.load(merged.bytes);
  assert.deepEqual(document.getPages().map(page => page.getWidth()), [400, 401, 300, 301, 302]);
  const extracted = await processPdfPages([first], { mode: 'extract', ranges: '3,1' });
  const selected = await PDFDocument.load(extracted.bytes);
  assert.deepEqual(selected.getPages().map(page => page.getWidth()), [302, 300]);
  for (const page of selected.getPages()) {
    const streams = page.node.lookup(PDFName.of('Contents'), PDFArray);
    const stream = streams.lookup(0, PDFRawStream);
    const operators = new TextDecoder().decode(decodePDFRawStream(stream).decode());
    assert.match(operators, /<566563746F722066697874757265> Tj/u); // Vector fixture text, not raster.
  }
});

test('drops page annotations, page actions and copied document-level actions/JS', async () => {
  const source = await makePdf([300], { interactive: true });
  const output = await processPdfPages([source], { mode: 'extract', ranges: '1' });
  const result = await PDFDocument.load(output.bytes);
  assert.equal(result.catalog.get(PDFName.of('OpenAction')), undefined);
  assert.equal(result.catalog.get(PDFName.of('Names')), undefined);
  assert.equal(result.catalog.get(PDFName.of('AA')), undefined);
  const node = result.getPage(0).node;
  assert.equal(node.get(PDFName.of('AA')), undefined);
  assert.ok(!node.get(PDFName.of('Annots')) || node.lookup(PDFName.of('Annots'), PDFArray).size() === 0);
  for (const [, object] of result.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFDict)) continue;
    for (const key of ['Subtype', 'S', 'URI', 'JS']) {
      const value = String(object.get(PDFName.of(key)));
      assert.doesNotMatch(value, /\/Link|\/URI|\/JavaScript|example\.invalid/u);
    }
  }
});

test('rejects false headers, protected PDF, cumulative page limit and aborted jobs', async () => {
  await assert.rejects(processPdfPages([new File(['not PDF'], 'fake.pdf')], { mode: 'extract', ranges: '1' }), /不是有效/);
  await assert.rejects(processPdfPages([await makePdf([300], { encrypted: true })], { mode: 'extract', ranges: '1' }), /加密保護/);
  const many = await makePdf(Array.from({ length: 51 }, (_, i) => i + 300));
  await assert.rejects(processPdfPages([many, many], { mode: 'merge' }), /100 頁/);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(processPdfPages([many], { mode: 'extract', ranges: '1', signal: controller.signal }), { name: 'AbortError' });
});

test('rotates selected pages relative to original, without changing page order or rasterizing text', async () => {
  const base = await PDFDocument.load(await (await makePdf([300,301,302],{interactive:true})).arrayBuffer());
  base.getPage(1).setRotation(degrees(270));
  base.getPage(2).setRotation(degrees(90));
  const source = new File([await base.save()],'scan.pdf');
  const result = await processPdfPages([source], {mode:'rotate',ranges:'３，２',rotation:90});
  const output = await PDFDocument.load(result.bytes);
  assert.equal(result.rotatedCount,2);
  assert.deepEqual(output.getPages().map(p=>p.getRotation().angle),[0,0,180]);
  assert.deepEqual(output.getPages().map(p=>p.getWidth()),[300,301,302]);
  for(const page of output.getPages()){
    const stream=page.node.lookup(PDFName.of('Contents'),PDFArray).lookup(0,PDFRawStream);
    assert.match(new TextDecoder().decode(decodePDFRawStream(stream).decode()),/ Tj/u);
    assert.ok(!page.node.get(PDFName.of('Annots')));
  }
  assert.deepEqual(base.getPages().map(p=>p.getRotation().angle),[0,270,90]);
});

test('rotates all pages left, but rejects invalid rotation degrees or page ranges', async () => {
  const source=await makePdf([300,400]);
  const output=await processPdfPages([source],{mode:'rotate',allPages:true,rotation:-90});
  assert.equal(output.rotatedCount,2);
  assert.deepEqual((await PDFDocument.load(output.bytes)).getPages().map(p=>p.getRotation().angle),[270,270]);
  for(const rotation of [0,45,360,'90',NaN]) {
    await assert.rejects(processPdfPages([source],{mode:'rotate',allPages:true,rotation}),/旋轉方向/u);
  }
  for(const ranges of ['','1,1','3','2-1','9e3']) {
    await assert.rejects(processPdfPages([source],{mode:'rotate',ranges,rotation:180}),/頁碼|重複|起始頁|數字/u);
  }
  await assert.rejects(processPdfPages([source,source],{mode:'rotate',allPages:true,rotation:180}),/一份/u);
});

test('delete page ranges preserve survivor order, including full-width input',()=>{
  assert.deepEqual(pagesAfterDeletion('５, ２－３',6),[0,3,5]);
  for(const ranges of ['1-6','2, 2','7','2,','', '3-1'])assert.throws(()=>pagesAfterDeletion(ranges,6));
  assert.throws(()=>pagesAfterDeletion('1',1),/保留至少一頁/);
});
test('delete produces a new PDF with original page order and selectable text', async()=>{
  const source=await makePdf([300,301,302,303,304],{interactive:true});
  const result=await processPdfPages([source],{mode:'delete',ranges:'4, 2'});
  assert.equal(result.removedCount,2);
  const output=await PDFDocument.load(result.bytes);
  assert.deepEqual(output.getPages().map(p=>p.getWidth()),[300,302,304]);
  assert.equal(output.catalog.get(PDFName.of('OpenAction')),undefined);
  const stream=output.getPage(0).node.lookup(PDFName.of('Contents'),PDFArray).lookup(0,PDFRawStream);
  assert.match(new TextDecoder().decode(decodePDFRawStream(stream).decode()), /<566563746F722066697874757265> Tj/u);
  const original=await PDFDocument.load(await source.arrayBuffer());
  assert.deepEqual(original.getPages().map(p=>p.getWidth()),[300,301,302,303,304]);
  await assert.rejects(processPdfPages([source],{mode:'delete',ranges:'1-5'}),/保留至少一頁/);
});
