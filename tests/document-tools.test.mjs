import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_COUNT_TEXT_UNITS, MAX_PDF_BYTES, MAX_PDF_PAGES, MAX_PDF_TEXT_UNITS, countText, extractPdfText } from '../src/modules/documentTools/documentTools.mjs';

function fixture(contents = '%PDF-1.7\n', size = 10, name = 'file.pdf') {
  return { name, size, arrayBuffer: async () => new TextEncoder().encode(contents).buffer };
}

function stream(pages, { numPages = pages.length } = {}) {
  const record = { options: 0, pages: 0, cleaned: 0, closed: 0 };
  return { record, open: () => {
    record.options += 1;
    return { destroy: async () => { record.closed += 1; }, promise: Promise.resolve({
      numPages, getPage: async i => {
        record.pages += 1;
        return { getTextContent: async () => ({ items: pages[i - 1] }), cleanup: () => { record.cleaned += 1; } };
      },
    }) };
  } };
}

test('counts mixed Chinese, graphemes, whitespace and CRLF', () => {
  assert.deepEqual(countText(''), { characters: 0, withoutSpaces: 0, lines: 0 });
  assert.deepEqual(countText('你 A👩‍🔬\r\ne\u0301\t'), { characters: 7, withoutSpaces: 4, lines: 2 });
  assert.throws(() => countText('A'.repeat(MAX_COUNT_TEXT_UNITS + 1)), /文字太長/);
});

test('rejects wrong extension, empty, oversized and mismatched PDF header before parser', async () => {
  const failOpen = () => assert.fail('parser must not start');
  await assert.rejects(extractPdfText(fixture('not a pdf', 20), failOpen), /不是有效的 PDF/);
  await assert.rejects(extractPdfText(fixture('', 0), failOpen), /空的/);
  await assert.rejects(extractPdfText(fixture('%PDF-1.7', 20, 'fake.docx'), failOpen), /請選擇 PDF/);
  const large = fixture('%PDF-1.7', MAX_PDF_BYTES + 1);
  large.arrayBuffer = () => assert.fail('oversize file must not be read');
  await assert.rejects(extractPdfText(large, failOpen), /10 MiB/);
});

test('rejects over-limit page count before first page and destroys parser', async () => {
  const { open, record } = stream([], { numPages: MAX_PDF_PAGES + 1 });
  await assert.rejects(extractPdfText(fixture(), open), /100 頁/);
  assert.deepEqual(record, { options: 1, pages: 0, cleaned: 0, closed: 1 });
});

test('extracts text and line endings; reports empty or scanned pages', async () => {
  const { open, record } = stream([[{ str: '你好' }, { str: ' world', hasEOL: true }, {}, { str: '下行' }], [{ str: '  ' }], [{ str: '第三頁' }]]);
  assert.deepEqual(await extractPdfText(fixture(), open), { text: '你好 world\n下行\n\n第三頁', pageCount: 3, emptyPages: [2] });
  assert.deepEqual(record, { options: 1, pages: 3, cleaned: 3, closed: 1 });
});

test('rejects wholly scanned/blank file and excessive text, closes parser in each case', async () => {
  const blank = stream([[]]);
  await assert.rejects(extractPdfText(fixture(), blank.open), /OCR/);
  assert.equal(blank.record.closed, 1);
  const huge = stream([[{ str: 'x'.repeat(MAX_PDF_TEXT_UNITS + 1) }]]);
  await assert.rejects(extractPdfText(fixture(), huge.open), /擷取的文字太長/);
  assert.equal(huge.record.cleaned, 1);
  assert.equal(huge.record.closed, 1);
});

test('cancellation prevents stale text and closes exactly once', async () => {
  const controller = new AbortController();
  let finish, announce, closed = 0;
  const readerStarted = new Promise(resolve => { announce = resolve; });
  const job = extractPdfText(fixture(), () => ({
    destroy: async () => { closed += 1; },
    promise: Promise.resolve({ numPages: 1, getPage: async () => ({
      getTextContent: () => new Promise(resolve => { finish = resolve; announce(); }),
    }) }),
  }), { signal: controller.signal });
  await readerStarted;
  controller.abort();
  finish({ items: [{ str: 'stale' }] });
  await assert.rejects(job, { name: 'AbortError' });
  assert.equal(closed, 1);
});
