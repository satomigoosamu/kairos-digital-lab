import React,{useState} from 'react';
import {calculateInterest,FREQUENCIES} from './interest.mjs';
const names={1:'每年',2:'每半年',4:'每季',12:'每月',365:'每日（按 365 天）'};
const fields=[['principal','本金',1e12],['annualRate','年利率 (%)',100],['years','年數',100]];
const box='mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-paper px-3 py-2 text-base focus-visible:outline focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian';
const btn='min-h-11 rounded-lg border border-zinc-300 px-4 text-sm focus-visible:outline focus-visible:outline-gold dark:border-zinc-700';
const number=new Intl.NumberFormat('zh-TW',{minimumFractionDigits:2,maximumFractionDigits:2});
const limits={principal:'本金需介於 0 至 1 兆。',annualRate:'年利率需介於 0% 至 100%。',years:'年數需介於 0 至 100 年。',final:'結果超過 1 兆，請縮小範圍。'};
export default function InterestWorkspace({onBack}){
 const [mode,setMode]=useState('compound'),[values,setValues]=useState({principal:'',annualRate:'',years:''});
 const [frequency,setFrequency]=useState(1),[result,setResult]=useState(null),[error,setError]=useState('');
 const clear=()=>{setResult(null);setError('');};
 function submit(e){
  e.preventDefault();clear();
  if(fields.some(([k])=>!values[k].trim())){setError('請填本金、年利率和年數。');return;}
  try{setResult(calculateInterest({...Object.fromEntries(fields.map(([k])=>[k,Number(values[k])])),mode,compoundsPerYear:frequency}));}
  catch(ex){setError(limits[ex.message]||'請確認輸入。');}
 }
 return <section aria-labelledby="kdl-interest-title" className="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:px-6">
  <button type="button" className={btn} onClick={onBack}>返回模組中心</button>
  <h1 id="kdl-interest-title" className="text-xl font-bold">單利與複利計算機</h1>
  <div role="group" aria-label="計息方式" className="flex gap-2">{[['simple','單利'],['compound','複利']].map(([key,label])=><button key={key} type="button" className={btn+' aria-pressed:border-gold aria-pressed:bg-gold-muted aria-pressed:font-semibold'} aria-pressed={mode===key} onClick={()=>{setMode(key);clear();}}>{label}</button>)}</div>
  <form noValidate onSubmit={submit} className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
   <div className="grid gap-3 sm:grid-cols-3">{fields.map(([k,label,max])=><label className="text-sm font-semibold" key={k}>{label}<input type="number" inputMode="decimal" min={0} max={max} step="any" value={values[k]} className={box} onChange={e=>{const value=e.target.value;setValues(curr=>({...curr,[k]:value}));clear();}} /></label>)}</div>
   {mode==='compound'&&<label className="block text-sm font-semibold">計息頻率<select className={box} value={frequency} onChange={e=>{setFrequency(Number(e.target.value));clear();}}>{FREQUENCIES.map(f=><option key={f} value={f}>{names[f]}</option>)}</select></label>}
   <button type="submit" className={btn+' bg-charcoal text-white dark:bg-gold dark:text-charcoal'}>試算</button>
   {error&&<p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
  </form>
  {result&&<section aria-label="試算結果" aria-live="polite" className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"><dl className="grid gap-3 sm:grid-cols-3">{[['本金',result.principal],['利息',result.interest],['到期金額',result.final]].map(([label,v])=><div key={label}><dt className="text-sm">{label}</dt><dd className="break-all font-mono font-semibold">{number.format(v)}</dd></div>)}</dl></section>}
  <details className="rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800"><summary className="cursor-pointer">計算假設</summary><p className="mt-2">{mode==='simple'?'利息＝本金 × 年利率 × 年數。':'到期金額＝本金 ×（1＋年利率 ÷ 每年計息次數）的（每年計息次數 × 年數）次方。非整期以同一公式估算。'}</p><p className="mt-2">利率固定，不計稅費、追加本金或換匯。僅在瀏覽器計算。</p></details>
 </section>;
}
