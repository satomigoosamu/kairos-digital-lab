import React,{useEffect,useRef,useState} from 'react';
import {createLab} from './reference/lab.mjs';
import {MORSE,COURSE_GROUPS} from './reference/morseCore.mjs';
import {KEY} from './reference/progress.mjs';
import {webAudio} from './reference/webAudio.mjs';
import './morse.css';
const GROUPS=[['學習',['learn','tree','board']],['練習',['encode','decode','listen']],['電報機',['key']],['轉換',['convert']]];
const LABEL={learn:'認識字元',tree:'電碼樹',board:'互動電路板',encode:'文字轉電碼練習',decode:'電碼轉文字練習',listen:'聽音辨識',key:'電報機',convert:'文字與電碼轉換'};
const FORMAT=x=>(x??'').replaceAll('.','·').replaceAll('-','−');
const LETTERS=Object.keys(MORSE).filter(x=>/^[A-Z]$/.test(x));
const XY={root:[200,46],T:[153,88],M:[101,88],O:[49,88],E:[247,88],I:[299,88],S:[351,88],H:[400,88],G:[101,145],Q:[49,145],Z:[101,201],U:[299,145],F:[299,201],V:[351,145],N:[153,257],K:[101,257],Y:[49,257],C:[101,313],A:[247,257],R:[299,257],L:[351,257],D:[153,369],X:[101,369],B:[153,425],W:[247,369],P:[299,369],J:[247,425]};
const BACK={};for(const c of LETTERS)BACK[MORSE[c]]=c;
const STAT={empty:'尚無紀錄',loaded:'已載入本機紀錄',saved:'已儲存',cleared:'已清除',conflict:'其他分頁已更新，未覆寫較新的紀錄。',read_failed:'無法讀取本機紀錄。',write_failed:'儲存失敗，保留本頁練習。',clear_failed:'清除失敗，紀錄未重設。',invalid:'紀錄無效，未自動覆寫。'};
const SIGNAL_TEXT={idle:'待命',starting:'準備播放',playing:'播放中',keying:'發報中',ended:'播放完成',stopped:'已停止',muted:'音量為 0',unavailable:'沒有可播放的電碼',error:'無法播放音訊。',limit:'音訊超過 30 秒，請縮短後重試。'};
const FINAL_PHASE={ended:'ended',muted:'muted',unavailable:'unavailable'};
function Diagram({path}){
 return <svg className="board-svg" viewBox="0 0 440 465" role="img" aria-label="黑金摩斯電碼路徑圖">
  {LETTERS.map(c=>{const code=MORSE[c],a=XY[BACK[code.slice(0,-1)]??'root'],b=XY[c];return <line key={c} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={path.startsWith(code)?'lit':''}/>})}
  {LETTERS.map(c=>{const [x,y]=XY[c],dash=MORSE[c].endsWith('-');return <g key={c} data-letter={c} className={path.startsWith(MORSE[c])?'lit':''}>{dash?<rect x={x-12} y={y-9} width="24" height="18" rx="4"/>:<circle cx={x} cy={y} r="10"/>}<text textAnchor="middle" x={x} y={y+4}>{c}</text></g>})}
  <text textAnchor="middle" x="200" y="39">起點</text>
 </svg>;
}
function Course({value,onChange,id='course'}){return <label>學習範圍 <select id={id} value={value} onChange={e=>onChange(Number(e.target.value))}>{COURSE_GROUPS.map((g,i)=><option key={g} value={i}>{i+1}｜{g}</option>)}</select></label>}
export default function MorseWorkspace({theme, onExit, onReload}){
 const ref=useRef(null),request=useRef(null),invoking=useRef(null),answerRef=useRef(null),heading=useRef(null),nextRef=useRef(null),settingsToggle=useRef(null),lastPlay=useRef(null),stopRef=useRef(null);
 const [v,setV]=useState(null),[mode,setMode]=useState('learn'),[phase,setPhase]=useState('idle'),[notice,setNotice]=useState(''),[other,setOther]=useState(false),[answer,setAnswer]=useState(''),[inputError,setInputError]=useState('');
 const [settingsOpen,setSettingsOpen]=useState(false);
 const ready=v!==null;
 useEffect(()=>{if(ready)heading.current?.focus()},[ready]);
 const refresh=l=>setV(l.view());
 useEffect(()=>{
   const storage={getItem:k=>localStorage.getItem(k),setItem:(k,x)=>localStorage.setItem(k,x),removeItem:k=>localStorage.removeItem(k)};
   const backend=(schedule,settings,signal)=>{
     const own=invoking.current;
     return webAudio(schedule,settings,signal,()=>{
       if(own && request.current===own && !signal.aborted)setPhase('playing');
     });
   };
   const instance=createLab({storage,backend,copy:v=>navigator.clipboard.writeText(v)});
   ref.current=instance;refresh(instance);
   const stop=()=>{request.current=null;instance.leave();refresh(instance);setPhase('idle')};
   const vis=()=>{if(document.hidden)stop()};
   const storageChanged=e=>{if(e.key===KEY||e.key===null)setOther(true)};
   document.addEventListener('visibilitychange',vis);
   window.addEventListener('pagehide',stop);window.addEventListener('blur',stop);window.addEventListener('storage',storageChanged);
   return ()=>{request.current=null;document.removeEventListener('visibilitychange',vis);window.removeEventListener('pagehide',stop);window.removeEventListener('blur',stop);window.removeEventListener('storage',storageChanged);ref.current=null;instance.dispose()};
 },[]);
 const act=fn=>{
   const l=ref.current;if(!l)return;
   const result=fn(l),next=l.view();
   // A no-op (e.g. retry saving) must not erase a playback that is still active.
   if(!request.current || next.audio.status!=='playing'){request.current=null;setPhase('idle')}
   setV(next);return result;
 };
 function go(next){setMode(next);setNotice('');setAnswer('');setInputError('');act(l=>{if(['encode','decode','listen'].includes(next)){l.switchMode('practice');const p=l.view().practice;if(p.mode!==next)l.selectPractice({mode:next,stage:p.stage,review:p.review})}else l.switchMode(next)})}
 async function play(target,control){
   const l=ref.current;if(!l)return;
   lastPlay.current=control;
   const own={};
   request.current=own;invoking.current=own;
   setPhase('starting');
   let pending;
   try{pending=l.play(target)}finally{invoking.current=null}
   const outcome=await pending;
   if(ref.current!==l||request.current!==own)return;
   request.current=null;
   if(document.activeElement===stopRef.current)lastPlay.current?.focus();
   const final=outcome==='cancelled'?'idle':FINAL_PHASE[outcome]??(l.view().audio.error==='AUDIO_LIMIT'?'limit':'error');
   refresh(l);setPhase(final);
 }
 async function copy(target){const l=ref.current;if(!l)return;const outcome=await l.copy(target);if(ref.current===l&&outcome!=='cancelled')setNotice(outcome==='copied'?'已複製':outcome==='copy_failed'?'複製失敗，請手動選取。':'沒有可複製的內容。');}
 const board=a=>{setNotice('');act(l=>l.board(a))};
 const key=(type,event,source)=>{
   if(source==='keyboard'&&event.code!=='Space')return;
   if(type==='down'&&source==='pointer'&&(event.button!==0||event.isPrimary===false))return;
   event.preventDefault();
   const id=source==='keyboard'?'Space':event.pointerId;
   const res=act(l=>l.key(type,{source,id,at:performance.now(),repeat:event.repeat,primary:event.isPrimary}));
   if(type==='down'&&source==='pointer'&&res==='started'){event.currentTarget.focus();try{event.currentTarget.setPointerCapture(id)}catch{}}
   if(type==='up'&&source==='pointer'&&event.currentTarget.hasPointerCapture(id))event.currentTarget.releasePointerCapture(id);
 };
 const selectPractice=patch=>{setAnswer('');setInputError('');act(l=>{const p=l.view().practice;return l.selectPractice({mode:p.mode,stage:p.stage,review:p.review,...patch})})};
 const stop=(phase==='starting'||phase==='playing')&&<button className="morse-stop" ref={stopRef} type="button" onClick={()=>{
   const fromStop=document.activeElement===stopRef.current;
   act(l=>l.stop());setPhase('stopped');
   if(fromStop)lastPlay.current?.focus();
 }}>停止播放</button>;
 const playButton=(label,target,disabled=false)=><button type="button" className="morse-play" disabled={disabled} onClick={e=>void play(target,e.currentTarget)}>{label}</button>;
 if(!v)return <p role="status">載入中</p>;
 const group=GROUPS.find(([,m])=>m.includes(mode)),p=v.practice,b=v.board,tree=mode==='tree'?v.tree:v.keyer,c=v.conversion;
 const signal=mode==='key'&&v.keyer.pressed?'keying':phase;
 const signalBadge=<p id="audio-status" className="morse-signal" data-signal={signal} role="status" aria-atomic="true"><span>{SIGNAL_TEXT[signal]}</span></p>;
 const showNearButtons=mode==='learn'||mode==='board'||mode==='convert';
 const msg=b.mode==='free'?b.free:b.practice, found=BACK[b.path]??'', complete=b.mode==='practice'&&msg===b.target;
 const canSpace=!complete&&!b.path&&msg.length>0&&msg.length<80&&!msg.endsWith(' ')&&(b.mode==='free'||b.target[msg.length]===' ');
 const storageWarning=other||['conflict','read_failed','write_failed','clear_failed','invalid'].includes(v.persistence);
 const boardSignal=x=>board({type:'signal',token:x});
 return <section className={'morse '+(theme==='dark'?'dark':'')} aria-label="摩斯電碼">
 <header><h1 tabIndex={-1} ref={heading}>摩斯電碼</h1><div className="morse-header-actions">
 <button className="morse-quiet" type="button" onClick={onExit}>返回模組中心</button>
 <button className="morse-quiet" type="button" ref={settingsToggle} aria-expanded={settingsOpen} aria-controls="morse-settings" onClick={()=>setSettingsOpen(x=>!x)}>設定</button></div></header>
 <section id="morse-settings" className="morse-settings" aria-label="摩斯電碼設定" hidden={!settingsOpen} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();setSettingsOpen(false);settingsToggle.current?.focus();}}}>
 <label>速度 {v.settings.wpm} WPM<input type="range" min="5" max="20" value={v.settings.wpm} onChange={e=>act(l=>l.configure({wpm:+e.target.value}))}/></label>
 <label>音量 {Math.round(v.settings.volume*100)}%<input type="range" min="0" max="100" value={Math.round(v.settings.volume*100)} onChange={e=>act(l=>l.configure({volume:+e.target.value/100}))}/></label>
 <p id="storage-status" role="status">{other?'其他分頁曾更新紀錄。 ':''}{STAT[v.persistence]??v.persistence}</p>
 <details className="morse-secondary"><summary>本機紀錄管理</summary>
 <div className="line"><button onClick={()=>{setOther(false);act(l=>l.save())}}>重試儲存</button><button onClick={()=>{if(window.confirm('重載會捨棄未儲存的內容，繼續？'))onReload()}}>重新載入</button><button onClick={()=>{if(window.confirm('確定清除摩斯電碼的本機紀錄及設定？')){const r=act(l=>l.clear(true));if(r?.status==='cleared'){setOther(false);setAnswer('');setInputError('')}}}}>清除紀錄</button></div></details>
 </section>
 {!settingsOpen&&storageWarning&&<p className="morse-storage-warning" role="status">{other?'其他分頁曾更新紀錄。':STAT[v.persistence]} 請到設定查看。</p>}
 <nav aria-label="主模式">{GROUPS.map(([title,sub])=><button key={title} aria-pressed={group[0]===title} onClick={()=>go(sub[0])}>{title}</button>)}</nav>
 {group[1].length>1&&<nav aria-label="子模式">{group[1].map(m=><button key={m} aria-pressed={m===mode} onClick={()=>go(m)}>{LABEL[m]}</button>)}</nav>}
 <article>
 <div className="morse-mode-head"><h2>{LABEL[mode]}</h2>
 {!showNearButtons&&signalBadge}</div>
 {mode==='learn'&&<><Course value={v.stage} onChange={stage=>act(l=>l.selectLesson(stage))}/><div className="line">{v.lesson.map(x=><button aria-label={x.character} aria-pressed={x.character===v.selected} key={x.character} onClick={()=>act(l=>l.selectCharacter(x.character))}>{x.character}</button>)}</div><output id="learn">{v.selected} {FORMAT(MORSE[v.selected])}</output><div className="line morse-playback" role="group" aria-label="播放控制">{playButton("播放字元")}{stop}{signalBadge}</div></>}
 {['tree','key'].includes(mode)&&<>
 {mode==='key'&&<button id="hold" type="button" aria-pressed={tree.pressed} onKeyDown={e=>key('down',e,'keyboard')} onKeyUp={e=>key('up',e,'keyboard')} onPointerDown={e=>key('down',e,'pointer')} onPointerUp={e=>key('up',e,'pointer')} onPointerCancel={()=>act(l=>l.stop())} onLostPointerCapture={()=>{if(ref.current?.view().keyer.pressed)act(l=>l.stop())}} onBlur={()=>{if(ref.current?.view().keyer.pressed)act(l=>l.stop())}}>按住發報（空白鍵）</button>}
 <div className="line"><button aria-label="短音" onClick={()=>act(l=>mode==='tree'?l.tree('append','.'):l.key('append','.'))}>·</button><button aria-label="長音" onClick={()=>act(l=>mode==='tree'?l.tree('append','-'):l.key('append','-'))}>−</button><button onClick={()=>act(l=>mode==='tree'?l.tree('undo'):l.key('undo'))}>退格</button><button onClick={()=>act(l=>mode==='tree'?l.tree('clear'):l.key('clear'))}>重置</button></div>
 <output id="signal">{FORMAT(tree.code)||'—'}</output><output id="letter">{tree.letter||'—'}</output><div className="line morse-playback" role="group" aria-label="播放控制">{playButton("播放字元",undefined,!tree.letter)}{stop}</div></>}
 {mode==='board'&&<>
 <div className="line"><button aria-pressed={b.mode==='free'} onClick={()=>board({type:'mode',mode:'free'})}>自由編譯</button><button aria-pressed={b.mode==='practice'} onClick={()=>board({type:'mode',mode:'practice'})}>電路板練習</button></div>
 {b.mode==='practice'&&<><p id="target" aria-label="練習目標">{[...b.target].map((x,i)=><span key={i} className={i<msg.length?'done':i===msg.length?'current':''}>{x}</span>)}</p><p id="board-score">{b.hits}/{b.attempts} 字母正確</p><p role="status">{b.feedback==='retry'?'字母不符，請重試。':b.feedback==='correct'?'正確。':''}</p></>}
 <output id="board-path">{FORMAT(b.path)||'—'} {found}</output>
 <div className="morse-board-keys" role="group" aria-label="輸入摩斯訊號"><button aria-label="電路板短音" disabled={complete||msg.length>=80} onClick={()=>boardSignal('.')}>· <span>點</span></button><button aria-label="電路板長音" disabled={complete||msg.length>=80} onClick={()=>boardSignal('-')}>− <span>劃</span></button></div>
 <div className="line"><button className="morse-primary" disabled={!found||complete||msg.length>=80} onClick={()=>board({type:'commit'})}>確認字母</button><button className="morse-quiet" disabled={!canSpace} onClick={()=>board({type:'space'})}>單字空格</button><button className="morse-quiet" disabled={!b.path} onClick={()=>board({type:'undo'})}>訊號退格</button></div>
 <Diagram path={b.path}/>
 {b.mode==='free'&&<label>直接選字<select id="lookup" value={found} onChange={e=>board({type:'lookup',letter:e.target.value})}><option value="">選擇 A–Z</option>{LETTERS.map(x=><option key={x}>{x}</option>)}</select></label>}
 <section className="morse-board-result" aria-label="電路板結果"><output id="board-text">{msg||'尚未輸入'}</output><output id="board-code">{FORMAT(b.code)}</output>
 {complete&&<button className="morse-primary" onClick={()=>board({type:'next'})}>下一個板上任務</button>}
 <div className="line morse-playback" role="group" aria-label="播放控制">{b.path&&playButton('播放路徑','path')}{b.code&&playButton('播放整段')}{stop}{signalBadge}</div>
 {msg.trim()&&<div className="line"><button className="morse-quiet" onClick={()=>void copy('text')}>複製文字</button><button className="morse-quiet" disabled={!b.code} onClick={()=>void copy('code')}>複製電碼</button></div>}</section>
 <details className="morse-secondary"><summary>更多操作</summary><div className="line">
 <button disabled={!b.path} onClick={()=>board({type:'reset'})}>重置路徑</button>{b.mode==='free'&&<><button disabled={!msg||!!b.path} onClick={()=>board({type:'delete'})}>刪除上一字元</button><button disabled={!msg} onClick={()=>{if(window.confirm('確定清空本段訊息？'))board({type:'clear',confirmed:true})}}>清空訊息</button></>}</div></details></>}
 {['encode','decode','listen'].includes(mode)&&<>
 <Course id="practice-course" value={p.stage} onChange={stage=>selectPractice({stage})}/><label><input type="checkbox" checked={p.review} onChange={e=>selectPractice({review:e.target.checked})}/> 先練錯題</label>
 <p id="question">{p.question.audio?'聽音辨識':p.question.character??FORMAT(p.question.code)}</p>{mode==='listen'&&<div className="line morse-playback" role="group" aria-label="播放控制">{playButton('播放題目')}{stop}</div>}
 <form onSubmit={e=>{e.preventDefault();const z=act(l=>l.submit(answer));setInputError(z?.status==='INVALID'?'請輸入有效的單一答案。':z?.status==='LIMIT'?'統計已達上限。':'');if(z?.status==='SCORED')requestAnimationFrame(()=>nextRef.current?.focus())}}>
 <label>答案<input id="answer" ref={answerRef} maxLength={mode==='encode'?16:4} value={answer} disabled={!!p.feedback} onChange={e=>setAnswer(e.target.value)}/></label>
 <div className="morse-practice-action">{p.feedback?<button key="next" className="morse-primary" ref={nextRef} type="button" onClick={()=>{if(act(l=>l.next())){setAnswer('');setInputError('');requestAnimationFrame(()=>answerRef.current?.focus())}}}>下一題</button>:<button key="submit" className="morse-primary" type="submit">提交</button>}</div>
 </form><p id="feedback" role="status">{p.feedback?(p.feedback.correct?'正確。':'再試下一題。')+' 正解：'+FORMAT(p.feedback.answer):inputError}</p><p id="stats">{p.stats.correct}/{p.stats.attempted} 題正確{p.suggestAdvance?' · 可進下一階段':''}</p><p>易錯字元：{v.review.map(x=>x.character).join('、')||'目前沒有'}</p></>}
 {mode==='convert'&&<>
 <label>轉換方向 <select value={c.direction} onChange={e=>{setNotice('');act(l=>l.edit(e.target.value,''))}}><option value="to">文字轉電碼</option><option value="from">電碼轉文字</option></select></label>
 <label>輸入<textarea id="convert-input" maxLength={c.maxLength} value={c.input} onChange={e=>{setNotice('');act(l=>l.edit(c.direction,e.target.value))}}/></label><small>上限 {c.maxLength} 字元，不支援中文字。</small>
 <button className="morse-primary" onClick={()=>{setNotice('');act(l=>l.translate())}}>轉換</button>
 <output id="convert-result">{c.result}</output>{c.error&&<p role="alert">輸入不符合轉換格式。</p>}
 {c.result?<div className="line morse-playback" role="group" aria-label="播放控制"><button className="morse-quiet" onClick={()=>void copy('code')}>複製</button>{playButton('播放轉換結果')}{stop}{signalBadge}</div>:<div hidden>{signalBadge}</div>}</>}
 <p id="notice" role="status">{notice}</p>
 </article>
 </section>;
}
