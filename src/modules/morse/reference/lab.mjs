// TEST_ONLY composition of unchanged reference modules. No DOM or real storage/audio adapter.
import {encode,decode,MAX_INPUT,MAX_CODE_INPUT} from './morseCore.mjs';
import {createPractice,lesson} from './practice.mjs';
import {createAudio} from './audio.mjs';
import {createStore,defaults,validateRecord,KEY} from './progress.mjs';
import {initial,reduce,fullCode} from './circuit.mjs';
import {createKeyer} from './keyer.mjs';
const MODES=['learn','practice','tree','board','key','convert'];
export function createLab({storage,backend,copy,random=Math.random}){
  // Optimistic raw-value guard: detects sequential stale-tab writes, NOT atomic CAS.
  let expected,conflict=false;
  function check(){const current=storage.getItem(KEY);if(expected===undefined&&current===null)expected=null;if(current!==expected){conflict=true;throw Error('STORAGE_CONFLICT')}}
  const adapter={getItem(k){return storage.getItem(k)},setItem(k,v){check();storage.setItem(k,v);expected=v},removeItem(k){check();storage.removeItem(k);expected=null}};
  try{expected=storage.getItem(KEY)}catch{expected=undefined}
  const store=createStore(adapter), loaded=store.load();
  let settings=loaded.record.settings, persistence=loaded.status,practice=createPractice({random,initialProgress:loaded.record.progress});
  const audio=createAudio(backend),keyer=createKeyer({wpm:settings.wpm}),tree=createKeyer({wpm:settings.wpm});
  audio.configure(settings);
  let mode='learn',stage=0,selected=lesson(0)[0].character,boardState=initial(),conversion={direction:'to',input:'',result:'',error:null},disposed=false,revision=0;
  const stop=()=>{audio.stop();keyer.cancel();revision++};
  function view(){return {mode,stage,selected,lesson:lesson(stage),practice:practice.view(),review:practice.reviewItems(),board:{...boardState,code:fullCode(boardState)},keyer:keyer.view(),tree:tree.view(),conversion:{...conversion,maxLength:conversion.direction==='to'?MAX_INPUT:MAX_CODE_INPUT},settings:{...settings},audio:audio.view(),persistence}}
  function persist(action){conflict=false;try{check()}catch{return {status:persistence=conflict?'conflict':'read_failed'}}const result=action();return {status:persistence=conflict?'conflict':result.status}}
  function save(){if(disposed)return {status:'disposed'};return persist(()=>store.save({version:1,settings,progress:practice.snapshot()}))}
  function clear(confirmed){if(disposed)return {status:'disposed'};if(confirmed!==true)return {status:'cancelled'};
    // Prepare the replacement before removing data; only publish it if clear succeeds.
    const fresh=createPractice({random});const result=persist(()=>store.clear(true));
    if(result.status==='cleared'){stop();settings=defaults();audio.configure(settings);keyer.setSpeed(settings.wpm);tree.setSpeed(settings.wpm);practice=fresh}return result}
  function switchMode(next){if(disposed||!MODES.includes(next))return false;if(next!==mode){stop();mode=next}return true}
  function configure(patch){if(disposed)return {status:'disposed'};const next=validateRecord({version:1,settings:{...settings,...patch},progress:practice.snapshot()}).settings;if(Object.keys(next).some(k=>next[k]!==settings[k])){stop();audio.configure(next);keyer.setSpeed(next.wpm);tree.setSpeed(next.wpm);settings=next;return save()}return {status:'unchanged'}}
  function selectLesson(n){if(disposed||mode!=='learn')return false;const entries=lesson(n);stop();stage=n;selected=entries[0].character;return true}
  function selectCharacter(c){if(disposed||mode!=='learn'||!lesson(stage).some(x=>x.character===c))return false;stop();selected=c;return true}
  function selectPractice(config){if(disposed||mode!=='practice')return false;practice.select(config);stop();return true}
  function submit(input){if(disposed||mode!=='practice')return {status:'UNAVAILABLE'};const result=practice.submit(input);if(result.status==='SCORED'){stop();save()}return result}
  function next(){if(disposed||mode!=='practice'||!practice.next())return false;stop();return true}
  function board(action){if(disposed||mode!=='board')return false;const updated=reduce(boardState,action);if(updated===boardState)return false;stop();boardState=updated;return true}
  function edit(direction,input){if(disposed||mode!=='convert'||!['to','from'].includes(direction))return false;stop();conversion={direction,input,result:'',error:null};return true}
  function translate(){if(disposed||mode!=='convert')return '';stop();let result='',error=null;try{result=conversion.direction==='to'?encode(conversion.input):decode(conversion.input)}catch(e){error=e.message}conversion={...conversion,result,error};return result}
  function key(action,arg){if(disposed||mode!=='key'||!['down','up','cancel','append','undo','clear'].includes(action))return 'ignored';const result=keyer[action](arg);if(result==='started'||action==='undo'||action==='clear')audio.stop();if((action==='up'||action==='append')&&['.','-'].includes(result)&&settings.volume>0)void audio.playCode(result);return result}
  function treeAction(action,arg){if(disposed||mode!=='tree'||!['append','undo','clear'].includes(action))return 'ignored';stop();return tree[action](arg)}
  function playable(){if(mode==='learn')return encode(selected);if(mode==='board')return fullCode(boardState);if(mode==='tree')return tree.view().letter?tree.view().code:'';if(mode==='key')return keyer.view().letter?keyer.view().code:'';if(mode==='convert'&&conversion.result)return conversion.direction==='to'?conversion.result:encode(conversion.result);return ''}
  async function play(target='message'){if(disposed)return 'disposed';if(settings.volume===0){audio.stop();return 'muted'}if(target==='path'&&mode==='board')return boardState.path?audio.playCode(boardState.path):'unavailable';if(target!=='message')return 'unavailable';if(mode==='practice'&&practice.view().mode==='listen')return audio.playSchedule(w=>practice.audio(w));const code=playable();return code?audio.playCode(code):'unavailable'}
  async function copyResult(target='code'){if(disposed)return 'disposed';const value=mode==='convert'?conversion.result:mode==='board'?target==='text'?(boardState.mode==='free'?boardState.free:boardState.practice).trim():target==='code'?fullCode(boardState):'':'';if(!value||typeof copy!=='function')return 'unavailable';const generation=revision;try{await copy(value);return revision===generation&&!disposed?'copied':'cancelled'}catch{return revision===generation&&!disposed?'copy_failed':'cancelled'}}
  function dispose(){stop();disposed=true;audio.dispose()}
  return Object.freeze({view,switchMode,configure,selectLesson,selectCharacter,selectPractice,submit,next,board,edit,translate,key,tree:treeAction,play,copy:copyResult,save,clear,stop,leave:stop,dispose});
}
