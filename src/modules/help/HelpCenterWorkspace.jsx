import React, { useId, useMemo, useState } from 'react';
import {
  FAQ_CATEGORIES,
  SAMPLE_FORMAT_REFERENCES,
  buildBuiltInFaqs,
  buildQuickStartSteps,
} from './helpCenterData';

function SearchIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function ChevronDownIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CopyIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function CheckIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function AlertIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function ExternalLinkIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

function isSafeHttpUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidEmailText(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  return trimmed.length > 3 && trimmed.includes('@') && !/\s/.test(trimmed);
}

function normalizePositiveInteger(value, fallback = 2) {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return value;
  }
  return fallback;
}

function deduplicateTags(tags) {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of tags) {
    if (raw === null || raw === undefined) continue;
    const trimmed = String(raw).trim();
    if (!trimmed) continue;
    const lowerKey = trimmed.toLowerCase();
    if (!seen.has(lowerKey)) {
      seen.add(lowerKey);
      result.push(trimmed);
    }
  }
  return result;
}

/**
 * G11＋G12 使用說明與 FAQ 中心（獨立掛載元件 — R1）
 * - 跟隨父層 `dark` class，不主動修改全站主題
 * - 不依賴外部狀態庫、IndexedDB、LocalStorage 或 router
 * - 使用 React useId() 確保多實例掛載時 DOM ID 絕不衝突
 */
export default function HelpCenterWorkspace({
  initialCategory = 'all',
  initialQuery = '',
  maxFreeProjects = 2,
  feedbackUrl = '',
  contactEmail = '',
  shortcuts = [],
  customFaqs = [],
  onClose,
}) {
  const instanceId = useId();
  const titleId = `${instanceId}-help-title`;
  const quickStartHeadingId = `${instanceId}-quick-start-heading`;
  const faqHeadingId = `${instanceId}-faq-heading`;
  const searchInputId = `${instanceId}-faq-search`;

  // FIX-06: 僅接受有限的正整數，其餘異常值（Infinity, NaN, 0, 負數, 小數, 字串等）一律退回 2
  const safeMaxProjects = normalizePositiveInteger(maxFreeProjects, 2);

  const validCategoryIds = useMemo(
    () => new Set(FAQ_CATEGORIES.map((c) => c.id)),
    []
  );

  const [selectedCategory, setSelectedCategory] = useState(
    validCategoryIds.has(initialCategory) ? initialCategory : 'all'
  );
  const [searchQuery, setSearchQuery] = useState(
    typeof initialQuery === 'string' ? initialQuery : ''
  );
  const [openFaqIds, setOpenFaqIds] = useState(() => new Set(['FAQ-01']));
  const [activeSampleId, setActiveSampleId] = useState(
    SAMPLE_FORMAT_REFERENCES[0].id
  );
  // copyFeedback: { [sampleId]: { status: 'success' | 'error', text: string } }
  const [copyFeedback, setCopyFeedback] = useState({});

  const quickStartSteps = useMemo(
    () => buildQuickStartSteps(safeMaxProjects),
    [safeMaxProjects]
  );

  // FIX-02: 排除空白問題/回答、去重標籤、保證最終 FAQ ID 絕對唯一無碰撞
  const allFaqs = useMemo(() => {
    const base = buildBuiltInFaqs(safeMaxProjects).map((item) => ({
      ...item,
      tags: deduplicateTags(item.tags),
    }));

    if (!Array.isArray(customFaqs) || customFaqs.length === 0) return base;

    const seenIds = new Set(base.map((item) => item.id));
    const normalizedCustom = [];

    customFaqs.forEach((item, idx) => {
      if (
        !item ||
        typeof item.question !== 'string' ||
        typeof item.answer !== 'string'
      ) {
        return;
      }

      const trimmedQuestion = item.question.trim();
      const trimmedAnswer = item.answer.trim();
      if (!trimmedQuestion || !trimmedAnswer) {
        return;
      }

      const rawBaseId =
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `FAQ-CUSTOM-${String(idx + 1).padStart(2, '0')}`;

      let uniqueId = rawBaseId;
      let suffix = 1;
      while (seenIds.has(uniqueId)) {
        uniqueId = `${rawBaseId}-${suffix}`;
        suffix += 1;
      }
      seenIds.add(uniqueId);

      normalizedCustom.push({
        id: uniqueId,
        category:
          validCategoryIds.has(item.category) && item.category !== 'all'
            ? item.category
            : 'exam',
        question: trimmedQuestion,
        answer: trimmedAnswer,
        tags: deduplicateTags(item.tags),
      });
    });

    return [...base, ...normalizedCustom];
  }, [safeMaxProjects, customFaqs, validCategoryIds]);

  const filteredFaqs = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return allFaqs.filter((item) => {
      const matchesCategory =
        selectedCategory === 'all' || item.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!keyword) return true;

      const inId = item.id.toLowerCase().includes(keyword);
      const inQuestion = item.question.toLowerCase().includes(keyword);
      const inAnswer = item.answer.toLowerCase().includes(keyword);
      const inTags = item.tags.some((tag) =>
        tag.toLowerCase().includes(keyword)
      );
      return inId || inQuestion || inAnswer || inTags;
    });
  }, [allFaqs, selectedCategory, searchQuery]);

  const activeSample = useMemo(
    () =>
      SAMPLE_FORMAT_REFERENCES.find((s) => s.id === activeSampleId) ||
      SAMPLE_FORMAT_REFERENCES[0],
    [activeSampleId]
  );

  const validShortcuts = useMemo(() => {
    if (!Array.isArray(shortcuts)) return [];
    return shortcuts.filter(
      (s) =>
        s &&
        typeof s.key === 'string' &&
        s.key.trim() &&
        typeof s.description === 'string' &&
        s.description.trim()
    );
  }, [shortcuts]);

  const hasValidFeedbackUrl = isSafeHttpUrl(feedbackUrl);
  const hasValidContactEmail = isValidEmailText(contactEmail);
  const showSupportFooter = hasValidFeedbackUrl || hasValidContactEmail;

  const toggleFaqItem = (id) => {
    setOpenFaqIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleExpandAllFiltered = () => {
    setOpenFaqIds((prev) => {
      const next = new Set(prev);
      filteredFaqs.forEach((item) => next.add(item.id));
      return next;
    });
  };

  const handleCollapseAllFiltered = () => {
    setOpenFaqIds((prev) => {
      const next = new Set(prev);
      filteredFaqs.forEach((item) => next.delete(item.id));
      return next;
    });
  };

  const handleCopySample = async (sample) => {
    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.clipboard ||
        typeof navigator.clipboard.writeText !== 'function'
      ) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(sample.code);
      setCopyFeedback((prev) => ({
        ...prev,
        [sample.id]: {
          status: 'success',
          text: '已複製範例內容',
        },
      }));
    } catch {
      setCopyFeedback((prev) => ({
        ...prev,
        [sample.id]: {
          status: 'error',
          text: '複製失敗，瀏覽器未授權剪貼簿權限，請手動選取文字複製',
        },
      }));
    }
  };

  const currentCopyFeedback = copyFeedback[activeSample.id];

  return (
    <section
      aria-labelledby={titleId}
      className="min-h-full w-full bg-[#FAF9F6] text-[#18181B] transition-colors dark:bg-[#121214] dark:text-zinc-100"
    >
      <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
        {/* 頂部標題區 */}
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E4E7] pb-5 dark:border-zinc-800">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#7C5E24] dark:text-[#C5A059]">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-[#C5A059]"
                />
                HELP &amp; FAQ CENTER
              </span>
              <span className="rounded border border-[#E4E4E7] bg-white px-2 py-0.5 font-mono text-[11px] text-[#52525B] dark:border-zinc-700 dark:bg-[#1E1E22] dark:text-zinc-400">
                不占用專案配額
              </span>
            </div>
            <h1
              id={titleId}
              className="mt-1.5 text-xl font-bold tracking-tight text-[#18181B] dark:text-zinc-100 sm:text-2xl"
            >
              使用說明與常見問題中心
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#52525B] dark:text-zinc-400 sm:text-sm">
              了解題庫匯入、本機瀏覽器儲存特性與資料備份注意事項，或透過關鍵字快速查詢排解方式。
            </p>
          </div>

          {typeof onClose === 'function' && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-medium text-[#18181B] transition hover:border-[#C5A059] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] dark:border-zinc-700 dark:bg-[#1E1E22] dark:text-zinc-200"
            >
              關閉說明
            </button>
          )}
        </header>

        {/* G11：任務導向快速上手順序流程 */}
        <section
          aria-labelledby={quickStartHeadingId}
          className="rounded-2xl border border-[#E4E4E7] bg-white p-4 dark:border-zinc-800 dark:bg-[#1E1E22] sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id={quickStartHeadingId}
                className="text-base font-bold text-[#18181B] dark:text-zinc-100"
              >
                操作流程概覽
              </h2>
              <p className="mt-0.5 text-xs text-[#52525B] dark:text-zinc-400">
                依照以下三個階段建立本機題庫並維護資料安全
              </p>
            </div>
            <span className="font-mono text-xs text-[#52525B] dark:text-zinc-400">
              LOCAL-FIRST WORKFLOW
            </span>
          </div>

          <ol className="relative space-y-5 border-l border-[#E4E4E7] pl-5 dark:border-zinc-700 sm:pl-6">
            {quickStartSteps.map((step) => (
              <li key={step.stepNumber} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-[#C5A059] bg-[#FAF9F6] dark:bg-[#1E1E22] sm:-left-[29px]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-[#C5A059] bg-[#C5A059]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#18181B] dark:text-[#C5A059]">
                    {step.stepNumber}
                  </span>
                  <h3 className="text-sm font-semibold text-[#18181B] dark:text-zinc-100">
                    {step.title}
                  </h3>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52525B] dark:text-zinc-300">
                  {step.summary}
                </p>
                <ul className="mt-2 space-y-1 text-xs leading-relaxed text-[#52525B] dark:text-zinc-400">
                  {step.details.map((detail, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C5A059]"
                      />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          {/* 合成題庫格式示意區塊（FIX-05：改用 aria-pressed 按鈕群組，確保語意與鍵盤操作一致） */}
          <div className="mt-6 border-t border-[#E4E4E7] pt-5 dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#18181B] dark:text-zinc-100">
                  題庫格式結構示意（人工合成資料）
                </h3>
                <p className="mt-0.5 text-xs text-[#52525B] dark:text-zinc-400">
                  {activeSample.disclaimer}
                </p>
              </div>

              <div
                role="group"
                aria-label="格式示意切換"
                className="flex flex-wrap items-center gap-1.5"
              >
                {SAMPLE_FORMAT_REFERENCES.map((sample) => {
                  const isSelected = sample.id === activeSample.id;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setActiveSampleId(sample.id)}
                      className={`inline-flex min-h-[44px] items-center justify-center rounded-lg border px-3 py-2 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] ${
                        isSelected
                          ? 'border-[#C5A059] bg-[#18181B] text-white dark:bg-[#C5A059] dark:text-[#18181B]'
                          : 'border-[#E4E4E7] bg-[#FAF9F6] text-[#52525B] hover:text-[#18181B] dark:border-zinc-700 dark:bg-[#121214] dark:text-zinc-300'
                      }`}
                    >
                      {sample.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-3 dark:border-zinc-800 dark:bg-[#121214] sm:p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#7C5E24] dark:text-[#C5A059]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#C5A059]"
                  />
                  {activeSample.badge}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopySample(activeSample)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#18181B] transition hover:border-[#C5A059] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] dark:border-zinc-700 dark:bg-[#1E1E22] dark:text-zinc-200"
                >
                  {currentCopyFeedback?.status === 'success' ? (
                    <CheckIcon className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <CopyIcon className="h-3.5 w-3.5" />
                  )}
                  <span>複製示意內容</span>
                </button>
              </div>

              <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[#18181B] dark:text-zinc-200">
                {activeSample.code}
              </pre>

              {currentCopyFeedback && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`mt-2.5 flex items-center gap-1.5 text-xs ${
                    currentCopyFeedback.status === 'success'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  {currentCopyFeedback.status === 'error' && (
                    <AlertIcon className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{currentCopyFeedback.text}</span>
                </p>
              )}
            </div>
          </div>

          {/* 選填：僅在外部明確傳入已驗證快捷鍵清單時顯示 */}
          {validShortcuts.length > 0 && (
            <div className="mt-6 border-t border-[#E4E4E7] pt-5 dark:border-zinc-800">
              <h3 className="text-sm font-semibold text-[#18181B] dark:text-zinc-100">
                鍵盤快捷鍵對照（桌機瀏覽器適用）
              </h3>
              <dl className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {validShortcuts.map((shortcut, index) => (
                  <div
                    key={`${shortcut.key}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-xs dark:border-zinc-800 dark:bg-[#121214]"
                  >
                    <dt className="text-[#52525B] dark:text-zinc-300">
                      {shortcut.description}
                    </dt>
                    <dd className="shrink-0">
                      <kbd className="rounded border border-[#E4E4E7] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#18181B] dark:border-zinc-700 dark:bg-[#1E1E22] dark:text-[#C5A059]">
                        {shortcut.key}
                      </kbd>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>

        {/* G12：可搜尋、可篩選的 FAQ 中心 */}
        <section
          aria-labelledby={faqHeadingId}
          className="space-y-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id={faqHeadingId}
                className="text-base font-bold text-[#18181B] dark:text-zinc-100"
              >
                常見問題與排解（FAQ）
              </h2>
              <p className="mt-0.5 text-xs text-[#52525B] dark:text-zinc-400">
                可依分類篩選或輸入關鍵字搜尋，點擊問題標題展開說明
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-[#52525B] dark:text-zinc-400">
                顯示 {filteredFaqs.length} / {allFaqs.length} 則
              </span>
              {filteredFaqs.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleExpandAllFiltered}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#52525B] transition hover:border-[#C5A059] hover:text-[#18181B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] dark:border-zinc-700 dark:bg-[#1E1E22] dark:text-zinc-300"
                  >
                    全部展開
                  </button>
                  <button
                    type="button"
                    onClick={handleCollapseAllFiltered}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs font-medium text-[#52525B] transition hover:border-[#C5A059] hover:text-[#18181B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] dark:border-zinc-700 dark:bg-[#1E1E22] dark:text-zinc-300"
                  >
                    全部收合
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 搜尋框與分類篩選列 */}
          <div className="space-y-3 rounded-2xl border border-[#E4E4E7] bg-white p-4 dark:border-zinc-800 dark:bg-[#1E1E22]">
            <div className="relative">
              <label htmlFor={searchInputId} className="sr-only">
                搜尋常見問題
              </label>
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52525B] dark:text-zinc-400" />
              <input
                id={searchInputId}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="輸入關鍵字搜尋（例如：無痕、快取、備份、PDF、上限）..."
                className="min-h-[44px] w-full rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] py-2 pl-9 pr-20 text-xs text-[#18181B] placeholder:text-[#52525B]/80 focus:border-[#C5A059] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] dark:border-zinc-700 dark:bg-[#121214] dark:text-zinc-100 dark:placeholder:text-zinc-500 sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1.5 top-1/2 inline-flex min-h-[36px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white px-2.5 text-xs font-medium text-[#52525B] hover:text-[#18181B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] dark:border-zinc-700 dark:bg-[#1E1E22] dark:text-zinc-300"
                >
                  清除
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="FAQ 問題分類篩選"
              className="flex items-center gap-2 overflow-x-auto pb-1"
            >
              {FAQ_CATEGORIES.map((category) => {
                const isActive = selectedCategory === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full border px-4 py-2 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] ${
                      isActive
                        ? 'border-[#C5A059] bg-[#18181B] text-white dark:bg-[#C5A059] dark:text-[#18181B]'
                        : 'border-[#E4E4E7] bg-[#FAF9F6] text-[#52525B] hover:border-zinc-300 hover:text-[#18181B] dark:border-zinc-700 dark:bg-[#121214] dark:text-zinc-300'
                    }`}
                  >
                    {category.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* FAQ 手風琴清單或搜尋無結果狀態 */}
          {filteredFaqs.length === 0 ? (
            <div
              role="status"
              className="rounded-2xl border border-[#E4E4E7] bg-white px-4 py-10 text-center dark:border-zinc-800 dark:bg-[#1E1E22] sm:px-6"
            >
              <p className="text-sm font-semibold text-[#18181B] dark:text-zinc-100">
                找不到符合條件的常見問題
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#52525B] dark:text-zinc-400">
                目前搜尋關鍵字「{searchQuery || '（空白）'}」在所選分類下無相符項目，建議嘗試較簡短的關鍵字或重設篩選條件。
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#18181B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] dark:bg-[#C5A059] dark:text-[#18181B]"
              >
                重設搜尋與分類
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredFaqs.map((item) => {
                const isExpanded = openFaqIds.has(item.id);
                const buttonId = `${instanceId}-faq-trigger-${item.id}`;
                const panelId = `${instanceId}-faq-panel-${item.id}`;

                return (
                  <article
                    key={item.id}
                    className={`overflow-hidden rounded-xl border transition-colors ${
                      isExpanded
                        ? 'border-[#C5A059] bg-white dark:border-[#C5A059]/70 dark:bg-[#1E1E22]'
                        : 'border-[#E4E4E7] bg-white dark:border-zinc-800 dark:bg-[#1E1E22]'
                    }`}
                  >
                    <h3 className="m-0">
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={panelId}
                        onClick={() => toggleFaqItem(item.id)}
                        className="flex min-h-[48px] w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-[#FAF9F6]/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C5A059] dark:hover:bg-zinc-800/40 sm:items-center sm:px-5"
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2.5">
                          <span className="w-fit shrink-0 rounded border border-[#E4E4E7] bg-[#FAF9F6] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#52525B] dark:border-zinc-700 dark:bg-[#121214] dark:text-[#C5A059]">
                            {item.id}
                          </span>
                          <span className="text-xs font-semibold leading-snug text-[#18181B] dark:text-zinc-100 sm:text-sm">
                            {item.question}
                          </span>
                        </div>
                        <ChevronDownIcon
                          className={`mt-0.5 h-4 w-4 shrink-0 text-[#52525B] transition-transform duration-200 dark:text-zinc-400 sm:mt-0 ${
                            isExpanded ? 'rotate-180 text-[#7C5E24] dark:text-[#C5A059]' : ''
                          }`}
                        />
                      </button>
                    </h3>

                    {/* FIX-05: 始終保留 panel DOM 節點並透過 hidden 控制顯示，確保 aria-controls 永遠指向有效元素 */}
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      hidden={!isExpanded}
                      className={
                        isExpanded
                          ? 'border-t border-[#E4E4E7] bg-[#FAF9F6]/50 px-4 py-3.5 text-xs leading-relaxed text-[#52525B] dark:border-zinc-800 dark:bg-[#121214]/40 dark:text-zinc-300 sm:px-5 sm:text-sm'
                          : 'hidden'
                      }
                    >
                      <div className="space-y-2 whitespace-pre-line">
                        {item.answer}
                      </div>

                      {item.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded border border-[#E4E4E7] bg-white px-2 py-0.5 font-mono text-[10px] text-[#52525B] dark:border-zinc-700 dark:bg-[#1E1E22] dark:text-zinc-400"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 底部支援入口（僅在外部有傳入有效聯絡或回饋資訊時顯示） */}
        {showSupportFooter && (
          <footer className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E4E4E7] bg-white p-4 text-xs dark:border-zinc-800 dark:bg-[#1E1E22] sm:flex-row sm:items-center sm:px-5">
            <div className="space-y-1">
              <p className="text-[#52525B] dark:text-zinc-300">
                仍未找到您需要的解答？可透過以下管道提供操作狀況說明：
              </p>
              <p className="text-[11px] text-[#7C5E24] dark:text-[#C5A059]">
                安全提醒：回報問題或寄送郵件時，請勿附上企業機密、完整私人題庫或任何個人敏感資訊。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {hasValidFeedbackUrl && (
                <a
                  href={feedbackUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#C5A059] bg-[#C5A059]/15 px-3.5 py-2 font-medium text-[#18181B] transition hover:bg-[#C5A059]/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] dark:text-[#C5A059]"
                >
                  <span>問題回報表單</span>
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                </a>
              )}
              {hasValidContactEmail && (
                <a
                  href={`mailto:${contactEmail.trim()}`}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-3.5 py-2 font-mono text-xs text-[#18181B] transition hover:border-[#C5A059] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] dark:border-zinc-700 dark:bg-[#121214] dark:text-zinc-200"
                >
                  {contactEmail.trim()}
                </a>
              )}
            </div>
          </footer>
        )}
      </div>
    </section>
  );
}
