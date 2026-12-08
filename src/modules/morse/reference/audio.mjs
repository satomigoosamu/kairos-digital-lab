// TEST_ONLY. Backend contract: on abort, silence synchronously, cancel any delayed start,
// and release resources. The reference only tests the controller, not a Web Audio backend.
import {timing,unitSeconds} from './morseCore.mjs';
const fail=()=>{throw Error('INVALID_SCHEDULE')};
function checked(schedule,wpm){const unit=unitSeconds(wpm);if(!schedule||!Array.isArray(schedule.events)||!schedule.events.length||schedule.events.length>500||!Number.isSafeInteger(schedule.totalUnits)||schedule.totalUnits<=0)fail();if(schedule.totalUnits*unit>30+1e-10)throw Error('AUDIO_LIMIT');let end=0;const events=[];for(const [i,e] of schedule.events.entries()){if(!e||!Number.isSafeInteger(e.start)||![1,3].includes(e.duration)||(i===0?e.start!==0:![1,3,7].includes(e.start-end)))fail();end=e.start+e.duration;events.push({start:e.start,duration:e.duration})}if(end!==schedule.totalUnits)fail();return {events,totalUnits:end,unit}}
export function createAudio(backend){if(typeof backend!=='function')throw Error('INVALID_BACKEND');let wpm=12,volume=0.3,status='idle',error=null,active=null,disposed=false;
  function view(){return {status,error,wpm,volume}}
  function stop(){const old=active;active=null;if(old)old.abort();status='idle';error=null;}
  function configure(patch){const nextWpm=patch.wpm===undefined?wpm:patch.wpm,nextVolume=patch.volume===undefined?volume:patch.volume;unitSeconds(nextWpm);if(typeof nextVolume!=='number'||!Number.isFinite(nextVolume)||nextVolume<0||nextVolume>1)throw Error('INVALID_VOLUME');if(nextWpm!==wpm||nextVolume!==volume)stop();wpm=nextWpm;volume=nextVolume;}
  async function playSchedule(makeSchedule){if(disposed)return 'disposed';stop();let schedule;try{schedule=checked(makeSchedule(wpm),wpm)}catch(e){status='error';error=['AUDIO_LIMIT','INVALID_INPUT','EMPTY_INPUT','EMPTY_WORD','INVALID_CODE','INVALID_SCHEDULE'].includes(e?.message)?e.message:'INVALID_SCHEDULE';return 'failed'}const ctl=new AbortController();active=ctl;status='playing';let cancelled;const cancel=new Promise(resolve=>{cancelled=()=>resolve('cancelled');ctl.signal.addEventListener('abort',cancelled,{once:true})});try{const result=await Promise.race([Promise.resolve(backend(schedule,{frequency:600,volume},ctl.signal)).then(()=> 'ended'),cancel]);if(active!==ctl)return 'cancelled';active=null;status='idle';return result}catch{if(active!==ctl)return 'cancelled';active=null;ctl.abort();status='error';error='PLAYBACK_FAILED';return 'failed'}finally{ctl.signal.removeEventListener('abort',cancelled)}}
  function playCode(code){return playSchedule(w=>timing(code,{wpm:w}))}
  function dispose(){disposed=true;stop()}
  return Object.freeze({view,configure,stop,playCode,playSchedule,dispose});
}
