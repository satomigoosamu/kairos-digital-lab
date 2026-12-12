import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, WandSparkles, Moon, Flower2, Crown, BookOpen, Heart, Compass, Shield, Lamp, Circle, Scale, Hourglass, Leaf, Droplets, Unlink, TowerControl, Star, CloudMoon, Sun, Bell, Globe, Sparkles } from 'lucide-react';
import { deal } from './deck.mjs';
import './tarot.css';

const emblems=[ArrowUpRight,WandSparkles,Moon,Flower2,Crown,BookOpen,Heart,Compass,Shield,Lamp,Circle,Scale,Hourglass,Leaf,Droplets,Unlink,TowerControl,Star,CloudMoon,Sun,Bell,Globe];
const positions=['眼前的事','值得留意','可以先做'];
const control='min-h-11 rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold';

export default function TarotWorkspace({onBack}){
 const [count,setCount]=useState(1);
 const [round,setRound]=useState({hand:[],picks:[],error:false});
 const resultsHeading=useRef(null);
 const firstCard=useRef(null);
 const focusDraw=useRef(false);
 const done=round.picks.length===count;
 useEffect(()=>{
  if(done)resultsHeading.current?.focus();
  else if(focusDraw.current&&round.hand.length){
   focusDraw.current=false;
   firstCard.current?.focus();
  }
 },[done,round.hand]);
 function start(nextCount, focus=false){
  try{
   const hand=deal();
   focusDraw.current=focus;
   setCount(nextCount);
   setRound({hand,picks:[],error:false});
  }catch{
   focusDraw.current=false;
   setCount(nextCount);
   setRound({hand:[],picks:[],error:true});
  }
 }
 useEffect(()=>{start(1);},[]);
 function choose(index){
  setRound(prior=>prior.picks.length>=count||prior.picks.includes(index)
   ?prior:{...prior,picks:[...prior.picks,index]});
 }
 return <section aria-label="免費塔羅" className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
  <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
   <div><h1 className="text-2xl font-bold">免費塔羅</h1><p className="mt-1 text-sm text-slateink dark:text-zinc-400">抽一張想想今天，或用三張牌換個角度看一件事。</p></div>
   {onBack&&<button type="button" onClick={onBack} className={control+' inline-flex items-center gap-2 border border-zinc-300 dark:border-zinc-700'}><ArrowLeft aria-hidden="true" size={16}/>返回模組中心</button>}
  </header>
  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-300 px-3 py-2 dark:border-zinc-700">
   <div><p className="font-semibold">黑金動態牌組</p><p className="text-sm text-slateink dark:text-zinc-400">78 張牌，支援單張與三張牌陣。</p></div>
   <a className={control+' inline-flex items-center gap-2 border border-zinc-300 dark:border-zinc-700'} href="/tarot-ink/"><WandSparkles size={16} aria-hidden="true"/>開啟動態牌組</a>
  </div>
  <div className="kdl-tarot-table">
   <div className="kdl-tarot-top">
    <div className="kdl-tarot-switch" role="group" aria-label="抽牌方式">
     {[1,3].map(n=><button key={n} type="button" className={control} aria-pressed={count===n} onClick={()=>{if(n!==count)start(n,true);}}>{n===1?'單張':'三張'}</button>)}
    </div>
    <p className="kdl-tarot-progress" role="status">{done?'抽牌完成':`已選 ${round.picks.length}／${count} 張`}</p>
   </div>
   {round.error?<p role="alert">這次沒洗好牌，請再試一次。</p>:<>
    <p className="kdl-tarot-invite">{done?'看看你翻開的牌。':`心裡想一件事，再選 ${count===1?'一':'三'} 張牌。`}</p>
    <div className="kdl-tarot-hand" role="group" aria-label="牌桌">
     {round.hand.map((card,index)=>{
      const order=round.picks.indexOf(index);
      const revealed=order!==-1;
      const Icon=emblems[card.id];
      return <button key={index} ref={index===0?firstCard:null} type="button" className="kdl-tarot-card" data-revealed={revealed} aria-disabled={revealed||done} aria-label={revealed?`第 ${index+1} 張：${card.name}`:`翻開第 ${index+1} 張牌`} onClick={()=>choose(index)}>
       <span className="kdl-tarot-frame" aria-hidden="true">
        <span className="kdl-tarot-card-number">{revealed?String(card.id).padStart(2,'0'):String(index+1).padStart(2,'0')}</span>
        {revealed?<Icon strokeWidth={1.45}/>:<Sparkles strokeWidth={1.3}/>}
        <span className="kdl-tarot-card-name">{revealed?card.name:'✧'}</span>
       </span>
      </button>;
     })}
    </div>
   </>}
   <div className="kdl-tarot-bottom">
    <p>共 22 張大阿爾克那</p>
    <button type="button" className={control+' kdl-tarot-reset'} onClick={()=>start(count,true)}>{round.error?'再試一次':'重新洗牌'}</button>
   </div>
  </div>
  {done&&<section className="mt-5" aria-labelledby="kdl-tarot-result">
   <h2 id="kdl-tarot-result" tabIndex={-1} ref={resultsHeading} className="mb-3 text-xl font-bold">這次抽到</h2>
   <ol className={'grid gap-3 '+(count===3?'sm:grid-cols-3':'')}>
    {round.picks.map((index,i)=>{
     const card=round.hand[index];
     return <li key={index} className="min-w-0 rounded-xl border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-obsidian-surface">
      {count===3&&<p className="mb-1 text-sm font-semibold text-slateink dark:text-zinc-400">{positions[i]}</p>}
      <h3 className="text-lg font-bold">{card.name}</h3>
      <p className="mt-1 text-sm font-medium text-slateink dark:text-zinc-300">{card.theme}</p>
      <p className="mt-3 leading-relaxed">{card.prompt}</p>
     </li>;
    })}
   </ol>
  </section>}
  <p className="mt-4 text-sm text-slateink dark:text-zinc-400">抽牌只供娛樂和自我整理，不預測結果。這次的牌不會被儲存。</p>
 </section>;
}
