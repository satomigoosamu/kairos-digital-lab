import React,{useEffect,useRef,useState} from 'react';
import { ArrowLeft } from 'lucide-react';
import { parseAmount } from './margin.mjs';
import { settleSale,minimumSale,displayNetAmount } from './feeNet.mjs';

const focus='focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold';
const secondary='inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-300 px-3 text-sm dark:border-zinc-700 '+focus;
const primary='inline-flex min-h-11 items-center justify-center rounded-lg bg-charcoal px-4 text-sm font-semibold text-white dark:bg-gold dark:text-charcoal '+focus;
const field='min-h-11 w-full min-w-0 rounded-lg border border-zinc-300 bg-paper px-2.5 text-base dark:border-zinc-700 dark:bg-obsidian '+focus;
const panel='min-w-0 space-y-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-obsidian-surface sm:p-4';
const muted='text-sm text-slateink dark:text-zinc-400';
const modes={net:'算實收',price:'反推售價'};

export default function FeeWorkspace({onBack}){
  const title=useRef(null),answer=useRef(null);
  const [mode,setMode]=useState('net'),[value,setValue]=useState({net:'',price:'',rate:'',fixed:''});
  const [errors,setErrors]=useState({}),[result,setResult]=useState(null);
  useEffect(()=>{title.current?.focus();},[]);
  useEffect(()=>{if(result)answer.current?.focus();},[result]);
  const rows=[
    [mode,mode==='net'?'售價':'目標實收','例：1000'],
    ['rate','比例手續費（%）','例：3.5'],
    ['fixed','每筆固定手續費','沒有就填 0'],
  ];
  function clear(){setErrors({});setResult(null);}
  function change(key,input){setValue(old=>({...old,[key]:input}));clear();}
  function calculate(event){
    event.preventDefault();
    const amounts={},bad={};
    for(const [key] of rows) {
      const amount=parseAmount(value[key]);
      amounts[key]=amount;
      if(amount===null || (key==='rate'&&amount>10000n)) {
        bad[key]=key==='rate'?'請輸入 0–100%，最多兩位小數。':'請輸入非負金額，最多 12 位整數、2 位小數，不加千分位。';
      }
    }
    if(Object.keys(bad).length){
      setErrors(bad);setResult(null);
      event.currentTarget.elements.namedItem(Object.keys(bad)[0])?.focus();return;
    }
    setErrors({});
    setResult(mode==='net'?settleSale(amounts.net,amounts.rate,amounts.fixed):minimumSale(amounts.price,amounts.rate,amounts.fixed));
  }
  return <section aria-labelledby="kdl-fee-title" className="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:px-6">
    <button type="button" className={secondary} onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/>返回模組中心</button>
    <header>
      <h1 id="kdl-fee-title" ref={title} tabIndex={-1} className="text-xl font-bold">手續費後實收</h1>
      <p className={'mt-1 '+muted}>算扣費後入袋多少，或反推最低售價。</p>
    </header>
    <div role="group" aria-label="計算方式" className="flex flex-wrap gap-2">
      {Object.entries(modes).map(([key,label])=><button key={key} type="button" aria-pressed={mode===key}
        className={secondary+' aria-pressed:border-gold aria-pressed:font-semibold'} onClick={()=>{if(mode!==key){setMode(key);clear();}}}>{label}</button>)}
    </div>
    <form className={panel} noValidate onSubmit={calculate}>
      <p id="kdl-fee-help" className={muted}>金額用同一幣別，不含稅、匯差或其他費用。</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {rows.map(([key,label,placeholder])=>{
          const id='kdl-fee-'+key;
          return <div className="min-w-0 space-y-1" key={key}>
            <label htmlFor={id} className="text-sm font-semibold">{label}</label>
            <input id={id} name={key} className={field} inputMode="decimal" maxLength={32}
              placeholder={placeholder} value={value[key]} aria-invalid={!!errors[key]} aria-describedby={errors[key]?id+'-error':'kdl-fee-help'} onChange={e=>change(key,e.target.value)}/>
            {errors[key]&&<p id={id+'-error'} className="text-sm text-red-700 dark:text-red-300">{errors[key]}</p>}
          </div>;
        })}
      </div>
      {Object.keys(errors).length>0&&<p className="sr-only" role="alert">請檢查標示的欄位。</p>}
      <button type="submit" className={primary}>計算</button>
    </form>
    {result&&<section className={panel} aria-labelledby="kdl-fee-result">
      <h2 id="kdl-fee-result" ref={answer} tabIndex={-1} className={'text-lg font-semibold '+focus}>{mode==='net'?'實收金額':'最低售價'}</h2>
      {result.reason ? <p role="status">{result.reason==='rate'?'比例手續費為 100%，增加售價也達不到這個目標。':'所需售價超過本工具的金額上限。'}</p> : <>
        <p className="break-words font-mono text-2xl font-semibold">{displayNetAmount(mode==='net'?result.net:result.price)}</p>
        {result.net<0n&&<p className="text-sm text-red-700 dark:text-red-300">手續費超過售價。</p>}
        <dl className="grid gap-2 sm:grid-cols-2">
          {(mode==='price'?[['扣費後實收',result.net]]:[['售價',result.price]]).concat([['總手續費',result.totalFees],['比例手續費',result.proportional],['固定手續費',result.fixed]]).map(([label,amount])=>
            <div key={label} className="min-w-0">
              <dt className={muted}>{label}</dt><dd className="break-words font-mono">{displayNetAmount(amount)}</dd>
            </div>)}
        </dl>
      </>}
    </section>}
    <details className={panel+' '+muted}>
      <summary className={'cursor-pointer '+focus}>計算方式</summary>
      <p>比例手續費先四捨五入至小數兩位，再加固定費。反推以小數兩位為單位，找第一個達到目標實收的售價。實際入帳以平台規則為準。</p>
    </details>
  </section>;
}
