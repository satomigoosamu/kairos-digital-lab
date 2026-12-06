import React, { useState } from 'react';
import { safeEvaluate } from './calculatorCore.mjs';

const KEYS = ['(', ')', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.'];
const KEY_STYLE = 'min-h-11 rounded-lg border border-zinc-200 bg-white font-mono text-base focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian-surface';

export default function BasicCalculator() {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState(null);

  function update(value) {
    setExpression(value);
    setResult(null);
  }

  return (
    <section aria-labelledby="g19-title" className="mx-auto max-w-md px-4 py-6 sm:px-6">
      <form
        onSubmit={(event) => { event.preventDefault(); setResult(safeEvaluate(expression)); }}
        className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-obsidian-surface"
      >
        <h2 id="g19-title" className="text-lg font-semibold">基礎計算機</h2>
        <div>
          <label htmlFor="g19-expression" className="block text-sm font-medium">算式</label>
          <input
            id="g19-expression"
            value={expression}
            onChange={(event) => update(event.target.value)}
            aria-describedby="g19-hint"
            aria-invalid={result?.ok === false || undefined}
            autoComplete="off"
            spellCheck={false}
            maxLength={160}
            placeholder="例如 (12 + 3) × 4"
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-paper px-3 py-3 font-mono focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian"
          />
          <p id="g19-hint" className="mt-1 text-xs text-slateink dark:text-zinc-400">
            支援四則運算、括號與百分比。10% 等於 0.1。
          </p>
        </div>
        <output htmlFor="g19-expression" aria-live="polite" className="block min-h-12 break-all rounded-lg bg-paper p-3 font-mono dark:bg-obsidian">
          {result?.ok ? `${result.approximate ? '≈ ' : ''}${result.text}` : result?.message}
        </output>
        <div className="grid grid-cols-4 gap-2" aria-label="計算機按鍵">
          {KEYS.map((key) => (
            <button key={key} type="button" className={KEY_STYLE} onClick={() => {
              if (expression.length < 160) update(expression + key);
            }}>{key}</button>
          ))}
          <button type="button" className={KEY_STYLE} onClick={() => update(expression.slice(0, -1))} aria-label="刪除最後一個字元">⌫</button>
          <button type="button" className={KEY_STYLE} onClick={() => update('')}>清除</button>
          <button type="submit" className="col-span-4 min-h-11 rounded-lg bg-charcoal font-semibold text-white focus-visible:outline-gold dark:bg-gold dark:text-charcoal">計算</button>
        </div>
      </form>
    </section>
  );
}
