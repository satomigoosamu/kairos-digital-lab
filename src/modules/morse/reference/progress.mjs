// TEST_ONLY. An injected Storage-compatible adapter, not shared KDL storage.
import {COURSE_GROUPS,MORSE,unitSeconds} from './morseCore.mjs';
export const KEY='kdl.morse.v1';
export const COUNT_LIMIT=1_000_000_000; // candidate defensive bound
const MAX_RAW=32768;
const MODES=['encode','decode','listen'];
const count=()=>({attempted:0,correct:0});
export const defaults=()=>({wpm:12,volume:0.3,theme:'light'});
export function emptyProgress(){return Object.fromEntries(MODES.map(m=>[m,{total:count(),stages:COURSE_GROUPS.map(count),chars:{}}]))}
const invalid=()=>{throw Error('INVALID_RECORD')};
function object(o){return o!==null&&typeof o==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(o))}
function keys(o,expected){if(!object(o)||Object.keys(o).length!==expected.length||expected.some(k=>!Object.hasOwn(o,k)))invalid()}
function counter(o,character=false){keys(o,character?['attempted','correct','wrong']:['attempted','correct']);const {attempted,correct}=o;if(!Number.isSafeInteger(attempted)||attempted<0||attempted>COUNT_LIMIT||!Number.isSafeInteger(correct)||correct<0||correct>attempted)invalid();if(character&&o.wrong!==attempted-correct)invalid();return character?{attempted,correct,wrong:o.wrong}:{attempted,correct}}
function sums(list){return list.reduce((a,c)=>({attempted:a.attempted+c.attempted,correct:a.correct+c.correct}),count())}
function equal(a,b){return a.attempted===b.attempted&&a.correct===b.correct}
export function validateProgress(p){keys(p,MODES);const out=emptyProgress();for(const m of MODES){const s=p[m];keys(s,['total','stages','chars']);const total=counter(s.total);if(!Array.isArray(s.stages)||s.stages.length!==COURSE_GROUPS.length||Object.keys(s.stages).length!==COURSE_GROUPS.length)invalid();const stages=Array.from(s.stages,x=>counter(x));if(!object(s.chars)||Object.keys(s.chars).length>36)invalid();const chars={};for(const [c,v] of Object.entries(s.chars)){if(!Object.hasOwn(MORSE,c))invalid();chars[c]=counter(v,true)}if(!equal(total,sums(stages))||!equal(total,sums(Object.values(chars))))invalid();out[m]={total,stages,chars}}return out}
export function validateRecord(r){keys(r,['version','settings','progress']);if(r.version!==1)invalid();keys(r.settings,['wpm','volume','theme']);const {wpm,volume,theme}=r.settings;unitSeconds(wpm);if(typeof volume!=='number'||!Number.isFinite(volume)||volume<0||volume>1||!['light','dark'].includes(theme))invalid();return {version:1,settings:{wpm,volume,theme},progress:validateProgress(r.progress)}}
const fresh=()=>({version:1,settings:defaults(),progress:emptyProgress()});
export function createStore(storage){
  function load(){let raw;try{raw=storage.getItem(KEY)}catch{return {status:'read_failed',record:fresh()}}if(raw===null)return {status:'empty',record:fresh()};try{if(typeof raw!=='string'||raw.length>MAX_RAW)invalid();return {status:'loaded',record:validateRecord(JSON.parse(raw))}}catch{return {status:'invalid',record:fresh()}}}
  function save(record){let raw;try{raw=JSON.stringify(validateRecord(record));if(raw.length>MAX_RAW)invalid()}catch{return {status:'invalid_record'}}const existing=load();if(!['empty','loaded'].includes(existing.status))return {status:existing.status};try{storage.setItem(KEY,raw);return {status:'saved'}}catch{return {status:'write_failed'}}}
  function clear(confirmed){if(confirmed!==true)return {status:'cancelled'};try{storage.removeItem(KEY);return {status:'cleared'}}catch{return {status:'clear_failed'}}}
  return Object.freeze({load,save,clear});
}
