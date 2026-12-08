export const MAX_TEXT_CHARS = 20000;
export const MAX_TEXT_LINES = 400;
const normalizeLines = text => text.replace(/\r\n?/g, '\n');
const horizontal = /[ \t\u00a0\u3000]/u;
const blank = /^[ \t\u00a0\u3000]*$/u;

function checkedText(text) {
  if (typeof text !== 'string') throw new TypeError('請輸入文字。');
  if (text.length > MAX_TEXT_CHARS) throw new RangeError('每欄最多 20,000 字。請分段處理。');
  const chunks = normalizeLines(text).split('\n');
  if (chunks.length > MAX_TEXT_LINES) throw new RangeError('每欄最多 400 行。請分段處理。');
  return chunks;
}

export function tidyText(text, {trimTrailing = true, dropBlank = false} = {}) {
  let lines = checkedText(text);
  if (trimTrailing) lines = lines.map(line => {
    let end = line.length;
    while (end > 0 && horizontal.test(line[end-1])) end--;
    return line.slice(0,end);
  });
  if (dropBlank) lines = lines.filter(line => !blank.test(line));
  return lines.join('\n');
}

// Bound both dimensions before allocating. Array rows are only adjacent original and revised lines.
export function diffLines(before, after) {
  const a = checkedText(before), b = checkedText(after);
  if (before === '') a.length = 0;
  if (after === '') b.length = 0;
  const cols=b.length+1, lcs=new Uint16Array((a.length+1)*cols);
  for (let i=a.length-1;i>=0;i--) {
    for (let j=b.length-1;j>=0;j--) {
      const k=i*cols+j;
      lcs[k]=a[i]===b[j] ? lcs[k+cols+1]+1 : Math.max(lcs[k+cols],lcs[k+1]);
    }
  }
  const changes=[];
  let i=0,j=0,removed=0,added=0;
  while(i<a.length || j<b.length) {
    if(i<a.length && j<b.length && a[i]===b[j]) {i++;j++;continue;}
    if(i<a.length && (j===b.length || lcs[(i+1)*cols+j]>=lcs[i*cols+j+1])) {
      changes.push({kind:'remove',line:i+1,text:a[i++]});removed++;
    } else {
      changes.push({kind:'add',line:j+1,text:b[j++]});added++;
    }
  }
  return {changes,removed,added};
}
