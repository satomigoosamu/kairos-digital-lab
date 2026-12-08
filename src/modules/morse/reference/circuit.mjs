// TEST_ONLY: isolated R4 integration reference, not a production patch or React component.
import {MORSE,encode} from './morseCore.mjs';
const letters=Object.entries(MORSE).filter(([c])=>/^[A-Z]$/.test(c));
const TASKS=Object.freeze(['HELLO','KDL','MORSE CODE','GOOD DAY','RADIO']);
export function initial(){return {mode:'free',path:'',free:'',practice:'',taskIndex:0,target:TASKS[0],attempts:0,hits:0,feedback:''}}
export function fullCode(s){const text=(s.mode==='free'?s.free:s.practice).trim();return text?encode(text):''}
export function reduce(s,a){
  const key=s.mode==='free'?'free':'practice',text=s[key],done=key==='practice'&&text===s.target;
  switch(a.type){

    case 'mode':return ['free','practice'].includes(a.mode)&&a.mode!==s.mode?{...s,mode:a.mode,path:'',feedback:''}:s;
    case 'signal':{if(done||text.length>=80||!['.','-'].includes(a.token))return s;const path=s.path+a.token;return letters.some(([,v])=>v.startsWith(path))?{...s,path,feedback:''}:s}
    case 'undo':return s.path?{...s,path:s.path.slice(0,-1)}:s;
    case 'reset':return s.path?{...s,path:''}:s;
    case 'commit':{const c=letters.find(([,v])=>v===s.path)?.[0];if(!c||done||text.length>=80)return s;if(key==='free')return {...s,free:text+c,path:'',feedback:''};const correct=c===s.target[text.length];return {...s,path:'',attempts:s.attempts+1,hits:s.hits+Number(correct),practice:correct?text+c:text,feedback:correct?'correct':'retry'}}
    case 'space':if(done||s.path||!text||text.endsWith(' ')||text.length>=80||(key==='practice'&&s.target[text.length]!==' '))return s;return {...s,[key]:text+' '};
    case 'lookup':return key==='free'&&a.letter===''?{...s,path:'',feedback:''}:key==='free'&&text.length<80&&typeof a.letter==='string'&&/^[A-Z]$/.test(a.letter)?{...s,path:MORSE[a.letter],feedback:''}:s;
    case 'clear':return key==='free'&&text&&a.confirmed===true?{...s,free:'',path:'',feedback:''}:s;
    case 'next':{if(!done)return s;const taskIndex=(s.taskIndex+1)%TASKS.length;return {...s,taskIndex,target:TASKS[taskIndex],practice:'',path:'',feedback:''}}
    case 'delete':return key==='free'&&!s.path&&text?{...s,free:text.slice(0,-1)}:s;
    default:return s
  }
}
