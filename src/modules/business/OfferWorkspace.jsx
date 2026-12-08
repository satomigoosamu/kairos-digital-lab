import React,{useEffect,useRef,useState} from 'react';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { OFFER_MODES, OfferError, totalOffer, formatCents, compareUnitPrices } from './offerComparison.mjs';

const focus='focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold';
const outline='inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-300 px-3 text-sm dark:border-zinc-700 '+focus;
const field='min-h-11 w-full rounded-lg border border-zinc-300 bg-paper px-2.5 text-base dark:border-zinc-700 dark:bg-obsidian '+focus;
const panel='min-w-0 space-y-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-obsidian-surface sm:p-4';
const subdued='text-sm text-slateink dark:text-zinc-400';
const keys=['a','b'];
const labels={a:'方案 A',b:'方案 B'};
const fields={
  price:{label:'原價（每件）',placeholder:'例：150'},
  count:{label:'件數',placeholder:'例：2',inputMode:'numeric'},
  fold:{label:'折數',placeholder:'例：8.5'},
  off:{label:'整組現折金額',placeholder:'例：50'},
  bundle:{label:'組合總價',placeholder:'例：250'},
};
const fieldLayout={
  percent:['price','count','fold'],off:['price','count','off'],
  second:['price','fold'],bundle:['count','bundle'],
};
const blank = mode => ({mode,price:'',count:'',fold:'',off:'',bundle:''});

export default function OfferWorkspace({onBack}){
  const heading=useRef(null), summary=useRef(null);
  const [offers,setOffers]=useState(()=>({a:blank('percent'),b:blank('bundle')}));
  const [errors,setErrors]=useState({}),[result,setResult]=useState(null);
  useEffect(()=>{heading.current?.focus();},[]);
  function update(key,name,value){
    setOffers(prev=>({...prev,[key]:{...prev[key],[name]:value}}));
    setResult(null);setErrors(prev=>({...prev,[key]:null}));
  }
  function compare(event){
    event.preventDefault();
    const form=event.currentTarget;
    const output={},invalid={};
    for(const key of keys){
      try{output[key]=totalOffer(offers[key]);}
      catch(error){
        invalid[key]=error instanceof OfferError?{field:error.field,message:error.message}:{field:'mode',message:'請確認優惠資料。'};
      }
    }
    setErrors(invalid);
    const first=keys.find(key=>invalid[key]);
    if(first){
      setResult(null);form.elements.namedItem(first+'-'+invalid[first].field)?.focus();return;
    }
    setResult({...output,winner:compareUnitPrices(output.a,output.b)});
  }
  useEffect(()=>{if(result)summary.current?.focus();},[result]);

  return <section aria-labelledby="kdl-offer-title" className="mx-auto max-w-4xl space-y-4 px-4 py-5 sm:px-6">
    <button type="button" className={outline} onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/>返回模組中心</button>
    <header>
      <h1 id="kdl-offer-title" ref={heading} tabIndex={-1} className="text-xl font-bold">折扣比價</h1>
      <p className={'mt-1 '+subdued}>比較同規格商品的每件價格和整組實付。</p>
    </header>
    <form noValidate onSubmit={compare} className="space-y-3">
      <p id="kdl-offer-help" className={subdued}>請用同一幣別。只算表內優惠，不含運費或其他費用。</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {keys.map(key=>{
          const offer=offers[key],error=errors[key];
          return <fieldset key={key} className={panel}>
            <legend className="px-0.5 text-sm font-semibold">{labels[key]}</legend>
            <div className="grid gap-1">
              <label htmlFor={`kdl-offer-${key}-mode`} className="text-sm font-semibold">優惠類型</label>
              <div className="relative">
                <select className={field+' appearance-none pr-9 text-charcoal dark:text-white dark:[color-scheme:dark]'} id={`kdl-offer-${key}-mode`} name={`${key}-mode`} value={offer.mode} onChange={e=>update(key,'mode',e.target.value)}>
                  {Object.entries(OFFER_MODES).map(([id,label])=><option key={id} value={id}>{label}</option>)}
                </select>
                <ChevronDown size={17} aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slateink dark:text-zinc-300"/>
              </div>
            </div>
            {offer.mode==='second' && <p className={subdued}>買兩件同價商品，只有第二件打折。</p>}
            {fieldLayout[offer.mode].map(name=>{
              const info=fields[name],id=`kdl-offer-${key}-${name}`,bad=error?.field===name;
              return <div key={name} className="grid gap-1">
                <label htmlFor={id} className="text-sm font-semibold">{offer.mode==='second'&&name==='fold'?'第二件折數':info.label}</label>
                <input id={id} name={`${key}-${name}`} inputMode={info.inputMode||'decimal'} value={offer[name]} maxLength={32} placeholder={info.placeholder}
                  className={field} aria-invalid={bad} aria-describedby={bad?id+'-error':'kdl-offer-help'}
                  onChange={e=>update(key,name,e.target.value)} />
                {bad&&<p id={id+'-error'} className="text-sm text-red-700 dark:text-red-300">{error.message}</p>}
              </div>;
            })}
          </fieldset>;
        })}
      </div>
      {Object.values(errors).some(Boolean) && <p role="alert" className="sr-only">請檢查標示的優惠欄位。</p>}
      <button type="submit" className={'min-h-11 rounded-lg bg-charcoal px-4 text-sm font-semibold text-white dark:bg-gold dark:text-charcoal '+focus}>比較實付</button>
    </form>
    {result&&<section className={panel} aria-labelledby="kdl-offer-result">
      <h2 ref={summary} tabIndex={-1} id="kdl-offer-result" className={'text-lg font-semibold '+focus}>{result.winner==='tie'?'兩個方案每件同價':`${labels[result.winner]} 的每件價格較低`}</h2>
      <dl className="grid gap-3 sm:grid-cols-2">
        {keys.map(key=><div className="min-w-0" key={key}>
          <dt className="text-sm font-medium">{labels[key]} · {String(result[key].count)} 件</dt>
          <dd className="break-words font-mono font-semibold">每件 {formatCents(result[key].average)}</dd>
          <dd className={'break-words '+subdued}>實付 {formatCents(result[key].total)}</dd>
        </div>)}
      </dl>
      <p className={subdued}>金額顯示到小數兩位。單價用未四捨五入的平均值比較。</p>
    </section>}
  </section>;
}
