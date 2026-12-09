import React,{useState} from 'react';
import {ChevronDown} from 'lucide-react';

export default function PdfReorderControls({originalPage,order,ready,onMove,buttonClass}){
 const [position,setPosition]=useState(null);
 const current=order.indexOf(originalPage)+1;
 const target=position??current;
 if(order.length<2)return <p className="text-sm text-slateink dark:text-zinc-400">只有一頁，不用重排。</p>;
 return <div className="flex flex-wrap items-end gap-2">
  <label htmlFor="kdl-pdf-target-position" className="block text-sm font-semibold">移到第幾位
   <span className="relative mt-1 block">
    <select id="kdl-pdf-target-position" aria-label="移到第幾位" value={target} onChange={e=>setPosition(Number(e.currentTarget.value))}
      className="min-h-11 appearance-none rounded-lg border border-zinc-300 bg-paper py-2 pl-3 pr-8 text-base text-charcoal focus-visible:outline focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian dark:text-zinc-100 [color-scheme:light] dark:[color-scheme:dark]">
      {order.map((_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}
    </select>
    <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"/>
   </span>
  </label>
  <button type="button" className={buttonClass} disabled={!ready||target===current} onClick={()=>{onMove(target);setPosition(null);}}>移動第 {originalPage} 頁</button>
 </div>;
}
