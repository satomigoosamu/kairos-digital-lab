// TEST_ONLY reference. The R2 core remains the only codec and timing source.
import {COURSE_GROUPS,encode,decode,timing} from './morseCore.mjs';
import {validateProgress,COUNT_LIMIT} from './progress.mjs';
const MODES=['encode','decode','listen'];
function group(stage){
  if(!Number.isInteger(stage)||stage<0||stage>=COURSE_GROUPS.length)throw new Error('INVALID_STAGE');
  return [...COURSE_GROUPS[stage]];
}
export function lesson(stage){return group(stage).map(character=>({character,code:encode(character)}))}
function counts(){return {attempted:0,correct:0}}
function summary({attempted,correct}){return {attempted,correct,accuracy:attempted?100*correct/attempted:null}}
export function createPractice({mode='encode',stage=0,review=false,random=Math.random,initialProgress}={}){
  const stats=Object.fromEntries(MODES.map(m=>[m,{total:counts(),stages:COURSE_GROUPS.map(counts),chars:new Map()}]));
  if(initialProgress!==undefined){const restored=validateProgress(initialProgress);for(const m of MODES){const {total,stages,chars}=restored[m];stats[m]={total,stages,chars:new Map(Object.entries(chars))};}}
  let current,answer,feedback=null;
  function pick(config,previous){
    let pool=group(config.stage); if(pool.length>1)pool=pool.filter(c=>c!==previous);
    if(config.review){const errors=pool.filter(c=>(stats[config.mode].chars.get(c)?.wrong??0)>0);if(errors.length)pool=errors;}
    const n=random();if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>=1)throw new Error('INVALID_RANDOM');
    return pool[Math.floor(n*pool.length)];
  }
  function select(config){
    const next={mode:config.mode,stage:config.stage,review:config.review??false};
    if(!MODES.includes(next.mode)||typeof next.review!=='boolean')throw new Error('INVALID_MODE');
    const selected=pick(next); current=next;answer=selected;feedback=null;return true;
  }
  select({mode,stage,review});
  function view(){
    const {mode,stage,review}=current,st=stats[mode],stageStats=summary(st.stages[stage]);
    return {mode,stage,review,question:mode==='encode'?{character:answer}:mode==='decode'?{code:encode(answer)}:{audio:true},feedback:feedback?{...feedback}:null,stats:summary(st.total),stageStats,suggestAdvance:stage<5&&stageStats.attempted>=10&&stageStats.accuracy>=80};
  }
  function submit(input){
    if(feedback)return {status:'ALREADY_ANSWERED'};
    let letter;
    try{
      letter=current.mode==='encode'?decode(input):decode(encode(input));
      if(letter.length!==1)throw new Error('EXPECTED_ONE_CHARACTER');
    }catch{return {status:'INVALID'}}
    const correct=letter===answer,st=stats[current.mode];
    if(st.total.attempted>=COUNT_LIMIT)return {status:'LIMIT'};
    const c=st.chars.get(answer)??{attempted:0,correct:0,wrong:0};
    for(const counter of [st.total,st.stages[current.stage],c]){counter.attempted++;if(correct)counter.correct++;}
    if(!correct)c.wrong++;st.chars.set(answer,c);
    feedback={correct,answer:current.mode==='encode'?encode(answer):answer};
    return {status:'SCORED',...feedback};
  }
  function next(){if(!feedback)return false;answer=pick(current,answer);feedback=null;return true}
  function audio(wpm=12){if(current.mode!=='listen')throw new Error('NOT_LISTENING');return timing(encode(answer),{wpm})}
  function reviewItems(){return [...stats[current.mode].chars].filter(([,c])=>c.wrong>0).map(([character,c])=>({character,...c})).sort((a,b)=>b.wrong-a.wrong||a.character.localeCompare(b.character))}
  function snapshot(){return validateProgress(Object.fromEntries(MODES.map(m=>{const {total,stages,chars}=stats[m];return [m,{total,stages,chars:Object.fromEntries(chars)}]})))}
  return Object.freeze({view,submit,next,select,audio,reviewItems,snapshot});
}
