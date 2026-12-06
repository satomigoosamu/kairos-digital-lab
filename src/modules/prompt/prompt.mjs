export const FIELDS = Object.freeze([
  Object.freeze({ key: 'role', label: '角色', placeholder: '例如：你是一位專業的研究助理…', rows: 2 }),
  Object.freeze({ key: 'task', label: '任務', placeholder: '例如：整理三項研究方法並比較適用情境…', rows: 4 }),
  Object.freeze({ key: 'constraints', label: '限制條件', placeholder: '例如：使用繁體中文，不得虛構資料…', rows: 3 }),
  Object.freeze({ key: 'format', label: '輸出格式', placeholder: '例如：先給結論，再以表格比較…', rows: 3 }),
]);
export const emptyFields = () => Object.fromEntries(FIELDS.map(({key}) => [key, '']));
const clean = (value) => typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : '';
export function buildPrompt(fields) {
  const sections = FIELDS.map(({ key, label }) => ({ key, label, value: clean(fields?.[key]) }));
  const ready = Boolean(sections.find(({ key }) => key === 'task').value);
  return { ready, text: sections.filter(({value}) => value).map(({label, value}) => `## ${label}\n${value}`).join('\n\n') };
}
export async function copyPrompt(fields, clipboard) {
  const { ready, text } = buildPrompt(fields);
  if (!ready) return { ok: false, reason: 'missing-task' };
  try {
    if (typeof clipboard?.writeText !== 'function') return { ok: false, reason: 'unavailable' };
    await clipboard.writeText(text);
    return { ok: true, text };
  } catch {
    return { ok: false, reason: 'denied' };
  }
}
