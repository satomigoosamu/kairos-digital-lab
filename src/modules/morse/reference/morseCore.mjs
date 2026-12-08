/** Standalone Morse Lab core. No DOM, storage, network or audio side effects. */
export const MORSE = Object.freeze({
  A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',0:'-----',1:'.----',2:'..---',3:'...--',4:'....-',5:'.....',6:'-....',7:'--...',8:'---..',9:'----.'
});
const REVERSE = new Map(Object.entries(MORSE).map(([k,v])=>[v,k]));
export const COURSE_GROUPS=Object.freeze(['ET','IANM','SURWDKGO','BFHJLPQVXYZC','0123456789','ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789']);
// Provisional prototype bounds, not final product policy.
export const MAX_INPUT=500;
// Longest canonical encoding: 500 five-signal digits plus 499 separators.
export const MAX_CODE_INPUT=MAX_INPUT*6-1;
const ASCII_WS=/[ \t\n\r\v\f]+/g;
function bounded(input, allowed, maxLength){
  if(typeof input!=='string'||input.length>maxLength||!allowed.test(input))throw new Error('INVALID_INPUT');
  const normalized=input.replace(ASCII_WS,' ').trim();
  if(!normalized)throw new Error('EMPTY_INPUT');
  return normalized;
}
export function encode(input){
  const text=bounded(input,/^[A-Za-z0-9 \t\n\r\v\f]*$/,MAX_INPUT).toUpperCase();
  return text.split(' ').map(word=>Array.from(word,c=>MORSE[c]).join(' ')).join(' / ');
}
function parse(input){
  const code=bounded(input,/^[.\-·−/ \t\n\r\v\f]*$/,MAX_CODE_INPUT).replaceAll('·','.').replaceAll('−','-');
  // Slashes are explicit word separators; allow surrounding whitespace, not empty words.
  const words=code.split('/').map(word=>{
    const trimmed=word.trim();
    if(!trimmed)throw new Error('EMPTY_WORD');
    return trimmed.split(' ').map(symbol=>{
      if(!REVERSE.has(symbol))throw new Error('INVALID_CODE');
      return symbol;
    });
  });
  const decodedLength=words.reduce((length,word)=>length+word.length,words.length-1);
  if(decodedLength>MAX_INPUT)throw new Error('INVALID_INPUT');
  return words;
}
export function decode(input){return parse(input).map(word=>word.map(s=>REVERSE.get(s)).join('')).join(' ')}
export function unitSeconds(wpm=12){
  if(typeof wpm!=='number'||!Number.isFinite(wpm)||wpm<5||wpm>20)throw new Error('INVALID_WPM');
  return 1.2/wpm;
}
export function timing(input,{wpm=12,maxSeconds=30}={}){
  const unit=unitSeconds(wpm);
  if(typeof maxSeconds!=='number'||!Number.isFinite(maxSeconds)||maxSeconds<=0||maxSeconds>30)throw new Error('INVALID_AUDIO_LIMIT');
  // Encoded output may be longer than the input limit; timing accepts the same bounded code as decode.
  const words=parse(input),events=[];let t=0;
  for(const [wi,word] of words.entries()){
    if(wi)t+=7;
    for(const [ci,code] of word.entries()){
      if(ci)t+=3;
      for(const [si,symbol] of Array.from(code).entries()){
        if(si)t+=1;
        const duration=symbol==='.'?1:3;
        events.push({start:t,duration}); t+=duration;
        if(t*unit>maxSeconds+1e-10)throw new Error('AUDIO_LIMIT');
      }
    }
  }
  return {events,totalUnits:t};
}
