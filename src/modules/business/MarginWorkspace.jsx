import React, { useState } from 'react';
import { calculateMargin, calculateBreakEven, parseAmount } from './margin.mjs';

const button = 'min-h-11 rounded-lg border border-zinc-300 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700';
const panel = 'rounded-xl border border-zinc-200 p-4 dark:border-zinc-800';
const field = 'mt-1 min-h-11 w-full min-w-0 rounded-lg border border-zinc-300 bg-paper px-3 py-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian';
const modes = { margin: '毛利與加價率', breakEven: '損益平衡' };
const initial = { margin: { price: '', cost: '' }, breakEven: { price: '', cost: '', fixed: '' } };

export default function MarginWorkspace({ onBack }) {
  const [mode, setMode] = useState('margin');
  const [inputs, setInputs] = useState(initial);
  const [result, setResult] = useState(null);
  const [errors, setErrors] = useState({});
  const marginMode = mode === 'margin';
  const labels = { price: '單件售價', cost: marginMode ? '單件成本' : '單件變動成本', fixed: '固定成本' };
  const keys = Object.keys(inputs[mode]);

  function clear() {
    setResult(null);
    setErrors({});
  }
  function submit(event) {
    event.preventDefault();
    const amounts = {};
    const invalid = {};
    for (const key of keys) {
      const value = inputs[mode][key];
      amounts[key] = parseAmount(value);
      if (amounts[key] === null) invalid[key] = !value.trim() ? '請填寫金額。' : '請輸入非負數，最多 12 位整數、2 位小數，不加千分位。';
    }
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      setResult(null);
      event.currentTarget.elements.namedItem(Object.keys(invalid)[0])?.focus();
      return;
    }
    const { price, cost, fixed } = amounts;
    setResult(marginMode ? calculateMargin(price, cost) : calculateBreakEven(price, cost, fixed));
  }

  const rows = !result ? [] : marginMode ? [
    ['單件毛利', result.profit],
    ['毛利率', result.margin ?? '不適用（售價為 0）'],
    ['加價率', result.markup ?? '不適用（成本為 0）'],
  ] : [
    ['單件貢獻毛利', result.contribution],
    ['損益平衡銷量', result.units === null ? '無法靠增加銷量達成' : `${result.units} 件`],
  ];
  return <section aria-labelledby="kdl-margin-title" className="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:px-6">
    <button type="button" className={button} onClick={onBack}>返回模組中心</button>
    <h1 id="kdl-margin-title" className="text-xl font-bold">毛利、加價率與損益平衡</h1>
    <div role="group" aria-label="計算項目" className="flex flex-wrap gap-2">
      {Object.entries(modes).map(([key, label]) => <button key={key} type="button" aria-pressed={mode === key}
        className={button + ' aria-pressed:border-gold aria-pressed:bg-gold-muted aria-pressed:font-semibold'} onClick={() => {
          if (mode !== key) { setMode(key); clear(); }
        }}>{label}</button>)}
    </div>
    <form noValidate onSubmit={submit} className={panel + ' space-y-3'}>
      <p id="kdl-margin-hint" className="text-sm text-zinc-600 dark:text-zinc-300">金額請用同一幣別，最多兩位小數。</p>
      <div className={'grid gap-3 ' + (marginMode ? 'sm:grid-cols-2' : 'sm:grid-cols-3')}>
        {keys.map(key => <div key={key} className="min-w-0">
          <label htmlFor={`kdl-margin-${key}`} className="text-sm font-semibold">{labels[key]}</label>
          <input id={`kdl-margin-${key}`} name={key} inputMode="decimal" maxLength={32} required
            aria-invalid={Boolean(errors[key])}
            aria-describedby={errors[key] ? `kdl-margin-${key}-error` : 'kdl-margin-hint'}
            value={inputs[mode][key]} className={field} onChange={({ target }) => {
              const value = target.value;
              setInputs(previous => ({ ...previous, [mode]: { ...previous[mode], [key]: value } }));
              clear();
            }} />
          {errors[key] && <p id={`kdl-margin-${key}-error`} className="mt-1 text-sm text-red-700 dark:text-red-300">{errors[key]}</p>}
        </div>)}
      </div>
      {Object.keys(errors).length > 0 && <p role="alert" className="sr-only">請修正金額欄位。</p>}
      <button type="submit" className={button + ' bg-charcoal font-semibold text-white dark:bg-gold dark:text-charcoal'}>計算</button>
    </form>
    <div aria-live="polite">
      {result && <section aria-label="計算結果" className={panel}>
        <dl className={'grid gap-3 ' + (marginMode ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
          {rows.map(([label, value]) => <div key={label} className="min-w-0">
            <dt className="text-sm">{label}</dt>
            <dd className="mt-1 break-words font-mono font-semibold">{value}</dd>
          </div>)}
        </dl>
        {!marginMode && result.scenario === 'any-volume' && <p className="mt-2 text-sm">固定成本為 0，售價等於單件變動成本，賣幾件都不賺不賠。</p>}
        {!marginMode && result.scenario === 'zero-only' && <p className="mt-2 text-sm">固定成本為 0，不賣就不賺不賠；每賣一件就多虧一件。</p>}
        {!marginMode && result.units === null && <p className="mt-2 text-sm">售價不高於單件變動成本，多賣也不會改善損益。</p>}
      </section>}
    </div>
    <details className={panel + ' text-sm'}>
      <summary className="cursor-pointer rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">計算方式</summary>
      {marginMode ? <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>單件毛利＝單件售價 − 單件成本</li>
        <li>毛利率＝單件毛利 ÷ 單件售價</li>
        <li>加價率＝單件毛利 ÷ 單件成本</li>
        <li>百分比四捨五入至小數點後兩位。</li>
      </ul> : <p className="mt-2">單件貢獻毛利＝單件售價 − 單件變動成本。固定成本 ÷ 單件貢獻毛利，結果無條件進位至整件。</p>}
    </details>
  </section>;
}
