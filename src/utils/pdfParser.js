/** PDF transport; parsing rules live in the dependency-free pdfParserCore.js. */
import * as pdfjsLib from 'pdfjs-dist';
import { getHeaderlessColumnIssues } from './pdfLayoutGuard.js';
import { parseSpatialTablePages, parseQuestionsWithDiagnostics, extractHorizontalRules, extractHiddenTextOrigins } from './pdfParserCore.js';
export { parseQuestionsWithDiagnostics, parseQuestionsFromText, parseQuestionsFromJson, SAMPLE_JSON_TEMPLATE } from './pdfParserCore.js';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export async function parsePdfFileWithDiagnostics(file, onFileRead) {
  const arrayBuffer = await file.arrayBuffer();
  onFileRead?.();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  let pdf;
  try { pdf = await loadingTask.promise; } catch (error) { await loadingTask.destroy().catch(() => {}); throw error; }

  const pagesItems = [];
  const flatPageTexts = [];

  try {
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.0 });
      const content = await page.getTextContent();
      const operators = await page.getOperatorList();
      const hiddenOrigins = extractHiddenTextOrigins(operators, pdfjsLib.OPS);

      const items = content.items
        .filter((item) => 'str' in item && item.str.trim() !== '')
        .map((item) => ({
          str: item.str.trim(),
          x: item.transform ? item.transform[4] : 0,
          y: item.transform ? item.transform[5] : 0,
          width: item.width || 0,
        }))
        .filter(item => !hiddenOrigins.some(p => Math.abs(p.y-item.y)<.5 && Math.abs(p.x-item.x)<.5));

      pagesItems.push({
        pageNum,
        width: viewport.width,
        height: viewport.height,
        items,
        rowRules: extractHorizontalRules(operators, pdfjsLib.OPS, viewport.width),
      });

      const sorted = [...items].sort((a, b) => {
        if (Math.abs(a.y - b.y) > 4) return b.y - a.y;
        return a.x - b.x;
      });
      const rows = [];
      let curRow = [];
      let curY = null;
      for (const it of sorted) {
        if (curY === null || Math.abs(it.y - curY) <= 4) {
          curRow.push(it);
          if (curY === null) curY = it.y;
        } else {
          rows.push(curRow);
          curRow = [it];
          curY = it.y;
        }
      }
      if (curRow.length > 0) rows.push(curRow);
      flatPageTexts.push(
        rows
          .map((r) =>
            r
              .sort((a, b) => a.x - b.x)
              .map((c) => c.str)
              .join(' ')
          )
          .join('\n')
      );
    }

    const spatialResult = parseSpatialTablePages(pagesItems);
    if (spatialResult) {
      return spatialResult;
    }

    const columnIssues = getHeaderlessColumnIssues(pagesItems);
    if (columnIssues.length) {
      // Do not expose guesses as an actionable preview or let valid pages
      // conceal a page whose reading order is uncertain.
      return { ...parseQuestionsWithDiagnostics(''), warnings: columnIssues, blocked: true };
    }
    const result = parseQuestionsWithDiagnostics(flatPageTexts.join('\n'));
    const blank = pagesItems.filter(page => !page.items.length).map(page => page.pageNum);
    if (blank.length) { result.blocked = true; result.warnings.push(`第 ${blank.join('、')} 頁沒有可擷取文字，可能是掃描頁，請確認原檔。`); }
    return result;
  } finally {
    await pdf.destroy();
  }
}

