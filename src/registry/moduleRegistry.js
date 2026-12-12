// Stable module IDs are independent from legacy navigation and project IDs.
export const CATEGORIES = Object.freeze([
  ['engineering', '工程技術', 'Engineering'],
  ['administration', '行政管理', 'Administration'],
  ['documents', '文件與文書', 'Document Tools'],
  ['business', '商業工具', 'Business'],
  ['learning', '學習與考試', 'Learning'],
  ['ai-productivity', 'AI 生產力', 'AI Productivity'],
  ['productivity', '通用效率', 'Productivity'],
  ['fortune', '命理與占卜', 'Fortune and Divination'],
].map(([id, label, english]) => Object.freeze({ id, label, english })));

export const NAVIGATION = Object.freeze([
  ['study', '學習工具'], ['engineering', '工程工具'],
  ['ai', 'AI 工具'], ['focus', '番茄鐘'],
].map(([id, label]) => Object.freeze({ id, label })));

const define = (id, label, categoryId, domain, toolId, sourceTaskIds, lifecycle, storage, staticPage) => Object.freeze({
  id, label, categoryId, surface: domain === 'support' ? 'global-support' : 'workspace',
  legacyEntry: Object.freeze({ domain, toolId }), sourceTaskIds: Object.freeze(sourceTaskIds),
  ...(staticPage ? { staticPage } : {}), lifecycle, status: 'implemented', access: 'free', storage: Object.freeze(storage),
});
export const MODULES = Object.freeze([
  define('study', '題庫練習室', 'learning', 'study', null, [], 'active-only', [
    Object.freeze({ kind: 'indexedDB', key: 'KairosStudyLabDB_v2/exam_projects', version: 1, backup: true }),
    Object.freeze({ kind: 'localStorage', key: 'kairos_session_v1:{projectId}', version: 1, backup: false }),
  ]),
  define('morse-lab', '摩斯電碼', 'learning', 'study', 'morse', ['KDL-MORSE-001'], 'active-only', [
    Object.freeze({ kind: 'localStorage', key: 'kdl.morse.v1', version: 1, backup: false }),
  ]),
  define('engineering-legacy', '常用單位換算', 'engineering', 'engineering', 'legacy', [], 'active-only', []),
  define('g18-converter', '個人化換算', 'engineering', 'engineering', 'converter', ['G18'], 'active-only', [
    Object.freeze({ kind: 'localStorage', key: 'kairos.g18.converter.v1', version: 1, backup: false }),
  ]),
  define('g19-calculator', '基礎計算機', 'engineering', 'engineering', 'calculator', ['G19'], 'active-only', []),
  define('ai-question-bank', '題庫指令', 'ai-productivity', 'ai', 'question-bank', [], 'active-only', []),
  define('g17-focus', '番茄鐘', 'productivity', 'focus', null, ['G17'], 'keep-mounted', []),
  define('tarot', '免費塔羅', 'fortune', 'catalog', 'tarot', ['KDL-TAROT-001'], 'active-only', []),
  define('zodiac', '星座運勢', 'fortune', 'catalog', 'zodiac', ['KDL-ZODIAC-001'], 'active-only', [], '/zodiac/'),
  define('text-lab', '文字整理與比對', 'documents', 'catalog', 'text', ['KDL-TEXT-001'], 'active-only', []),
  define('organizer', '記事本與日曆', 'administration', 'catalog', 'organizer', ['KDL-ORGANIZER-001'], 'active-only', [
    Object.freeze({ kind: 'localStorage', key: 'kdl.organizer.v1', version: 1, backup: false }),
  ]),
  define('document-tools','文書工具','documents','catalog','documents',['KDL-DOC-001'],'active-only',[]),
  define('business-interest','單利與複利計算機','business','catalog','business',['KDL-BIZ-001'],'active-only',[]),
  define('business-fee', '手續費後實收', 'business', 'catalog', 'business-fee', ['KDL-BIZ-004'], 'active-only', []),
  define('business-offer', '折扣比價', 'business', 'catalog', 'business-offer', ['KDL-BIZ-003'], 'active-only', []),
  define('business-margin', '毛利、加價率與損益平衡', 'business', 'catalog', 'business-margin', ['KDL-BIZ-002'], 'active-only', []),
  define('qr-maker', 'QR Code 產生器', 'business', 'catalog', 'qr', ['KDL-QR-001'], 'active-only', []),
  define('pdf-pages', 'PDF 頁面整理', 'documents', 'catalog', 'pdf-pages', ['KDL-PDF-002'], 'active-only', []),
  define('pdf-image', 'PDF 轉圖片', 'documents', 'catalog', 'pdf-image', ['KDL-PDF-IMAGE-001'], 'active-only', []),
  define('pdf-compress', 'PDF 壓縮', 'documents', 'catalog', 'pdf-compress', ['KDL-PDF-COMPRESS-001'], 'active-only', []),
  define('image-compress', '圖片壓縮與縮尺寸', 'documents', 'catalog', 'image-compress', ['KDL-IMAGE-COMPRESS-001'], 'active-only', []),
  define('image-pdf', '圖片轉 PDF', 'documents', 'catalog', 'image-pdf', ['KDL-IMAGE-PDF-001'], 'active-only', []),
  define('sheet-tools', 'CSV 與 Excel 互轉', 'documents', 'catalog', 'sheet-tools', ['KDL-SHEET-001'], 'active-only', []),
  define('help-center', '使用說明與 FAQ', null, 'support', null, ['G11', 'G12'], 'global-dialog', []),
]);

export function validateRegistry(modules = MODULES, categories = CATEGORIES) {
  const ids = new Set(), entries = new Set(), categoryIds = new Set(categories.map(c => c.id));
  for (const m of modules) {
    if (!m || typeof m.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(m.id) || ids.has(m.id)) throw new Error('Invalid or duplicate module ID');
    ids.add(m.id);
    if (!m.label || m.status !== 'implemented' || m.access !== 'free') throw new Error(`Invalid module metadata: ${m.id}`);
    if (!['workspace', 'global-support'].includes(m.surface) || (m.surface === 'workspace' ? !categoryIds.has(m.categoryId) : m.categoryId !== null)) throw new Error(`Invalid category: ${m.id}`);
    if (!m.legacyEntry || !(m.surface === 'workspace' ? (NAVIGATION.some(n => n.id === m.legacyEntry.domain) || (m.legacyEntry.domain === 'catalog' && typeof m.legacyEntry.toolId === 'string' && m.legacyEntry.toolId.length > 0)) : m.legacyEntry.domain === 'support')) throw new Error(`Invalid entry: ${m.id}`);
    if (m.staticPage !== undefined && (m.legacyEntry.domain !== 'catalog' || m.staticPage !== '/'+m.id+'/')) throw new Error(`Invalid static module: ${m.id}`);
    const entry = JSON.stringify([m.legacyEntry.domain, m.legacyEntry.toolId]);
    if (entries.has(entry)) throw new Error(`Duplicate entry: ${m.id}`);
    entries.add(entry);
    if (!['active-only', 'keep-mounted', 'global-dialog'].includes(m.lifecycle) || !Array.isArray(m.storage) || !Array.isArray(m.sourceTaskIds)) throw new Error(`Invalid contract: ${m.id}`);
  }
  return true;
}
validateRegistry();
export const getModule = id => MODULES.find(m => m.id === id);
export const modulesForDomain = domain => MODULES.filter(m => m.legacyEntry.domain === domain);
