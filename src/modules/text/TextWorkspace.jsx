import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Copy } from 'lucide-react';
import { MAX_TEXT_CHARS, diffLines, tidyText } from './textTools.mjs';

const secondary='inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-300 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700';
const primary='inline-flex min-h-11 items-center justify-center rounded-lg bg-charcoal px-4 text-sm font-semibold text-white disabled:opacity-40 dark:bg-gold dark:text-charcoal';
const panel='space-y-2 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-obsidian-surface sm:p-4';
const area='block min-h-32 w-full rounded-lg border border-zinc-300 bg-paper p-2.5 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700 dark:bg-obsidian';
const emptyMark={' ':'·','\t':'⇥','\u00a0':'⍽','\u3000':'□'};
const visibleText=text=>text.replace(/[ \t\u00a0\u3000]/gu,c=>emptyMark[c]);

export default function TextWorkspace({onBack}) {
  const title=useRef(null), output=useRef(null), request=useRef(0);
  const [mode,setMode]=useState('tidy');
  const [source,setSource]=useState('');
  const [other,setOther]=useState('');
  const [trim,setTrim]=useState(true);
  const [drop,setDrop]=useState(false);
  const [showSpaces,setShowSpaces]=useState(false);
  const [invalid,setInvalid]=useState({source:false,other:false});
  const [result,setResult]=useState(null);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  useEffect(()=>{title.current?.focus();},[]);

  function resetResult() {request.current++;setResult(null);setError('');setNotice('');}
  function updateSource(e,key,write,previous) {
    resetResult();
    const field=e.currentTarget;
    if(field.value.length>MAX_TEXT_CHARS){
      field.value=previous;
      setInvalid(state=>({...state,[key]:true}));
      return;
    }
    setInvalid(state=>({...state,[key]:false}));write(field.value);
  }
  function process(){
    resetResult();
    try{
      if(mode==='tidy'){
        const text=tidyText(source,{trimTrailing:trim,dropBlank:drop});
        setResult({text,...diffLines(source,text)});
      }else{
        setResult(diffLines(source,other));
      }
    }catch(err){setError(err.message);}
  }
  async function copy(){
    const stamp=++request.current;
    setNotice('');
    try{
      await navigator.clipboard.writeText(result.text);
      if(request.current===stamp)setNotice('已複製。');
    }catch{
      if(request.current!==stamp)return;
      output.current?.focus();
      output.current?.select();
      setNotice('無法自動複製，請使用瀏覽器的複製功能。');
    }
  }
  const blocked=invalid.source || (mode==='compare' && invalid.other);
  return <section aria-labelledby="kdl-text-title" className="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6">
    <button type="button" onClick={onBack} className={secondary}><ArrowLeft size={16} aria-hidden="true" />返回模組中心</button>
    <header>
      <h1 id="kdl-text-title" tabIndex={-1} ref={title} className="text-xl font-bold">文字整理與比對</h1>
      <p id="kdl-text-limit" className="mt-1 text-sm text-slateink dark:text-zinc-400">文字不會上傳或儲存。切換工具或重整後清除。每欄上限：20,000 字、400 行。</p>
    </header>
    <div role="group" aria-label="文字工具模式" className="flex flex-wrap gap-2">
      {[['tidy','整理文字'],['compare','比對兩段文字']].map(([id,label])=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>{if(id!==mode){setMode(id);resetResult();}}} className={secondary+' aria-pressed:border-gold aria-pressed:font-semibold'}>{label}</button>)}
    </div>
    <div className={mode==='compare'?'grid gap-3 sm:grid-cols-2':''}>
      <div className={panel}><label htmlFor="kdl-text-source" className="block text-sm font-semibold">原文</label>
        <textarea id="kdl-text-source" aria-describedby="kdl-text-limit" aria-invalid={invalid.source || undefined} rows={6} className={area} value={source} onChange={e=>updateSource(e,'source',setSource,source)} placeholder="貼上原文" spellCheck={false} />
      </div>
      {mode==='compare' && <div className={panel}><label htmlFor="kdl-text-other" className="block text-sm font-semibold">新版文字</label>
        <textarea id="kdl-text-other" aria-describedby="kdl-text-limit" aria-invalid={invalid.other || undefined} rows={6} className={area} value={other} onChange={e=>updateSource(e,'other',setOther,other)} placeholder="貼上新版文字" spellCheck={false} />
      </div>}
    </div>
    {mode==='tidy' && <fieldset className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      <legend className="text-xs text-slateink dark:text-zinc-400">整理選項</legend>
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={trim} onChange={e=>{setTrim(e.target.checked);resetResult();}} />清除行尾空白</label>
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={drop} onChange={e=>{setDrop(e.target.checked);resetResult();}} />刪除空行</label>
    </fieldset>}
    {(blocked || error) && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{blocked?'這次貼上的內容超過 20,000 字，未套用。請先分段再貼。':error}</p>}
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={primary} disabled={blocked || (mode==='tidy'?!source:!source&&!other)} onClick={process}>{mode==='tidy'?'查看整理結果':'開始比對'}</button>
      <button type="button" className={secondary} onClick={()=>{setSource('');setOther('');setInvalid({source:false,other:false});resetResult();}}>清除輸入</button>
    </div>
    {result && <>
      {mode==='tidy' && <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2"><label htmlFor="kdl-text-result" className="text-sm font-semibold">整理後</label>
          <button type="button" className={secondary} disabled={!result.text} onClick={copy}><Copy size={15} aria-hidden="true" />複製結果</button>
        </div>
        <textarea ref={output} id="kdl-text-result" className={area} readOnly rows={5} value={result.text} />
        {result.text==='' && <p className="text-sm text-slateink dark:text-zinc-400">整理後沒有文字。</p>}
      </div>}
      <section aria-labelledby="kdl-text-diff" className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="kdl-text-diff" className="text-sm font-semibold">變更的行</h2>
          {!!result.changes.length && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={showSpaces} onChange={e=>setShowSpaces(e.target.checked)} />顯示空白符號</label>}
        </div>
        <p role="status" className="text-sm text-slateink dark:text-zinc-400">{result.changes.length?`刪除 ${result.removed} 行，新增 ${result.added} 行`:'沒有差異。'}</p>
        {!!result.changes.length && <ol className="divide-y divide-zinc-200 dark:divide-zinc-700">
          {result.changes.map((row,index)=><li key={index} className="grid min-w-0 grid-cols-[5.5rem_minmax(0,1fr)] gap-2 py-2 text-xs">
            <span className={row.kind==='remove'?'text-red-700 dark:text-red-300':'text-emerald-800 dark:text-emerald-300'}>{row.kind==='remove'?'原文':'新版'}第 {row.line} 行</span>
            <span className="whitespace-pre-wrap [overflow-wrap:anywhere] font-mono">{row.text===''?'（空行）':showSpaces?visibleText(row.text):row.text}</span>
          </li>)}
        </ol>}
      </section>
    </>}
    <p role="status" className="text-sm text-slateink dark:text-zinc-400">{notice}</p>
  </section>;
}
