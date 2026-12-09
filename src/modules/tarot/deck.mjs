// Card names are traditional; all reflection text and visual treatments are original to KDL.
export const CARDS = Object.freeze([
 ['愚者','起步','如果不用一次就做對，你會先試哪一步？'],
 ['魔術師','動手','你手邊已經有哪些東西，可以拿來試一次？'],
 ['女祭司','留白','你忽略了哪個小細節，值得安靜想一想？'],
 ['皇后','照料','最近有哪件小事，值得你多花一點心力照顧？'],
 ['皇帝','界線','哪一條規則能讓你少為同一件事反覆做決定？'],
 ['教皇','請教','有誰做過類似的事，你可以請他分享一次經驗？'],
 ['戀人','取捨','如果只能留下一個條件，哪個最不能退讓？'],
 ['戰車','方向','為了完成最重要的事，你能暫時擱下什麼？'],
 ['力量','耐心','哪件事不必硬推，換個說法或放慢一點反而會好做？'],
 ['隱者','獨處','不看任何人的建議，你自己最在意的是什麼？'],
 ['命運之輪','轉折','哪個變化不是你能控制的？你還能調整哪一部分？'],
 ['正義','衡量','如果要向別人說明這個選擇，你拿得出哪些事實？'],
 ['倒吊人','換個角度','先把原本的做法放一邊，事情還有哪種解法？'],
 ['死神','收尾','哪件事其實已經告一段落，可以不用再撐下去？'],
 ['節制','調整','與其全部重來，有沒有一個小調整可以先試？'],
 ['惡魔','鬆手','有什麼讓你覺得非做不可，其實可以少做一點？'],
 ['高塔','重整','如果原本的計畫走不通，哪一部分還值得保留？'],
 ['星星','盼望','哪個小進展會讓你知道，自己沒有白費力氣？'],
 ['月亮','辨認','你現在擔心的事，哪些已經發生，哪些還只是猜測？'],
 ['太陽','看見','最近有什麼做得不錯，只是你還沒好好承認？'],
 ['審判','回顧','回頭看一次舊選擇，你會保留什麼、改掉什麼？'],
 ['世界','完成','完成這一段之後，你想怎麼替自己收個尾？'],
].map(([name, theme, prompt],id)=>Object.freeze({id,name,theme,prompt})));

export function deal(next=()=>globalThis.crypto.getRandomValues(new Uint32Array(1))[0]) {
 const deck=[...CARDS];
 for(let i=0;i<5;i++){
  const width=deck.length-i;
  const bound=2**32-(2**32%width);
  let accepted=false;
  for(let attempt=0;attempt<16;attempt++){
   const word=next();
   if(!Number.isInteger(word)||word<0||word>=2**32)throw new RangeError('Invalid random word');
   if(word>=bound)continue;
   const j=i+word%width;
   [deck[i],deck[j]]=[deck[j],deck[i]];
   accepted=true;
   break;
  }
  if(!accepted)throw new RangeError('Could not deal a hand');
 }
 return deck.slice(0,5);
}
