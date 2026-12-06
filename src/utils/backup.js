import { validHistory } from './studyProgress.js';
import { parseQuestionsFromJson, isSafeQuestionId } from './pdfParserCore.js';

export function validateBackup(raw, limit) {
  const data = JSON.parse(raw);
  if (data?.format !== 'kairos-backup' || data.version !== 1 || !Array.isArray(data.projects) || data.projects.length > limit) throw new Error('備份版本、格式或專案數不符。');
  const ids = new Set();
  for (const p of data.projects) {
    if (!p || typeof p.id !== 'string' || !p.id || ids.has(p.id) || typeof p.title !== 'string' || !p.title.trim()) throw new Error('備份專案資料或 ID 無效。');
    ids.add(p.id);
    // A backup is stored verbatim, not normalized like a new JSON import.
    if (!Array.isArray(p.questions) || !p.questions.length || p.questions.some(q =>
      !q || !isSafeQuestionId(q.id) || typeof q.question !== 'string' || !Array.isArray(q.options) ||
      !Number.isInteger(q.answerIndex) || (q.explanation !== undefined && typeof q.explanation !== 'string') ||
      (q.sourceNumber !== undefined && (!Number.isInteger(q.sourceNumber) || q.sourceNumber < 1)) ||
      (q.type !== undefined && !['choice','boolean'].includes(q.type)))) throw new Error('備份題庫結構無效，請使用原始備份格式。');
    parseQuestionsFromJson(JSON.stringify(p.questions));
    const c = p.config;
    if (!c || !Number.isInteger(c.questionCount) || c.questionCount < 1 || c.questionCount > p.questions.length || !Number.isFinite(c.passingScore) || c.passingScore < 1 || c.passingScore > 100 || typeof c.shuffle !== 'boolean') throw new Error('備份測驗設定無效。');
    if (p.examHistory !== undefined && !validHistory(p.examHistory)) throw new Error('備份歷史成績無效。');
    const qids = new Set(p.questions.map(q => q.id));
    if (!Array.isArray(p.wrongQuestionIds) || p.wrongQuestionIds.some(id => !qids.has(id)) || !p.wrongCounts || typeof p.wrongCounts !== 'object' || Array.isArray(p.wrongCounts) || Object.entries(p.wrongCounts).some(([id,n]) => !qids.has(id) || !Number.isInteger(n) || n < 0)) throw new Error('備份錯題紀錄無效。');
  }
  return data.projects;
}

export function serializeBackup(projects) {
  return JSON.stringify({ format: 'kairos-backup', version: 1, exportedAt: new Date().toISOString(), projects }, null, 2);
}
