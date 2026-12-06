// Conservative fallback guard, not a general-purpose column reader.
// Only used after the established spatial table parser declines the document.
const questionStart = /^(?:[([{【（][A-I1-9OX○✕][)\]}】）]\s*)?(?:第\s*\d{1,4}\s*題|Q\s*\d{1,4}\b|\(?\d{1,4}\)?\s*[.、:：)\]]|\d{1,4}\s+\S)/i;
const normalize = text => text.replace(/[Ａ-Ｚ０-９]/g, c => String.fromCharCode(c.charCodeAt(0)-0xfee0));

export function getHeaderlessColumnIssues(pages) {
  const issues = [];
  for (const page of pages) {
    const items = page.items.filter(it => typeof it.str === 'string' && it.str.trim() &&
      Number.isFinite(it.x) && Number.isFinite(it.y) && Number.isFinite(it.width) && it.width >= 0);
    const intervals = items.map(it => [it.x, it.x + it.width]).sort((a,b) => a[0]-b[0]);
    const covered = [];
    for (const interval of intervals) {
      const last = covered.at(-1);
      if (last && interval[0] <= last[1]) last[1] = Math.max(last[1],interval[1]);
      else covered.push([...interval]);
    }
    // Require a real empty gutter, question anchors on both sides, and
    // overlapping vertical ranges. Ordinary indents or separate full rows
    // alone do not establish interleaving columns.
    const minGutter = Math.max(24, (Number.isFinite(page.width) ? page.width : 800)*0.06);
    for (let i=1; i<covered.length; i++) {
      if (covered[i][0]-covered[i-1][1] < minGutter) continue;
      const split = (covered[i][0]+covered[i-1][1])/2;
      const left = items.filter(it => it.x+it.width < split);
      const right = items.filter(it => it.x > split);
      if (![left,right].every(lane => lane.some(it => questionStart.test(normalize(it.str).trim())))) continue;
      const top = lane => lane.reduce((max,it) => Math.max(max,it.y),-Infinity);
      const bottom = lane => lane.reduce((min,it) => Math.min(min,it.y),Infinity);
      if (Math.min(top(left),top(right)) < Math.max(bottom(left),bottom(right))-4) continue;
      issues.push(`第 ${page.pageNum} 頁疑似無表頭多欄題目，無法可靠確認閱讀順序，已阻擋匯入。請整理為單欄 PDF 或使用 JSON 後重新匯入。`);
      break;
    }
  }
  return issues;
}
