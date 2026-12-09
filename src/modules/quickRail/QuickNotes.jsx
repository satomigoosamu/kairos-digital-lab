import React from 'react';

const muted='text-sm text-slateink dark:text-zinc-400';
const openButton='min-h-11 rounded-lg bg-charcoal px-3 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold dark:bg-gold dark:text-charcoal';

function preview(text){
 const chars=Array.from(text.trim().replace(/\s+/gu,' '));
 return chars.length<=120?chars.join(''):chars.slice(0,119).join('')+'…';
}

export default function QuickNotes({summary,onOpenNotes}){
 const {recentNotes,blocked}=summary;
 return <div className="space-y-3">
  {blocked ? <p role="status" className={muted}>無法讀取這個瀏覽器的記事。</p>
    : recentNotes.length ? <ul aria-label="近期記事" className="space-y-2">
      {recentNotes.map(({id,title,body})=><li key={id} className="rounded-lg border border-[#c3aa71] border-l-4 border-l-[#9b793d] bg-[#f1e6cd] px-3 py-2 text-[#3a2c19] dark:border-[#715c33] dark:border-l-[#c5a059] dark:bg-[#342b1c] dark:text-[#f1e1bf]">
        <h3 className="break-words text-sm font-semibold [overflow-wrap:anywhere]">{title}</h3>
        {body.trim()&&<p className="mt-1 line-clamp-2 break-words text-sm [overflow-wrap:anywhere]">{preview(body)}</p>}
      </li>)}
    </ul> : <p className={muted}>還沒有記事。</p>}
  <button type="button" onClick={onOpenNotes} className={openButton}>開啟記事本</button>
 </div>;
}
