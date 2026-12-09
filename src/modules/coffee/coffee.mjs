export const COFFEE_KEY='kdl.coffeePrompt.v1';
export const COOLDOWN=30*86400000;
export const freshState=()=>({count:0,days:0,lastDay:'',lastShown:0,optOut:false});
const int=(value,max)=>Number.isSafeInteger(value)&&value>=0&&value<=max;
export function readState(raw){
 if(raw===null)return freshState();
 try{
  const s=JSON.parse(raw);
  if(!s||!int(s.count,3)||!int(s.days,2)||!int(s.lastShown,8640000000000000)||typeof s.optOut!=='boolean'||
    typeof s.lastDay!=='string'||(s.days===0?s.lastDay!==''||s.count!==0:
      !/^\d{4}-\d{2}-\d{2}$/.test(s.lastDay)||s.count<s.days))return null;
  return {count:s.count,days:s.days,lastDay:s.lastDay,lastShown:s.lastShown,optOut:s.optOut};
 }catch{return null;}
}
export function countDownload(s,now,blocked){
 if(!s||s.optOut||!int(now,8640000000000000)||now<s.lastShown)return {state:s,offer:false};
 const date=new Date(now);
 const day=[date.getFullYear(),date.getMonth()+1,date.getDate()].map((v,i)=>String(v).padStart(i===0?4:2,'0')).join('-');
 if(day<s.lastDay)return {state:s,offer:false};
 const count=Math.min(3,s.count+1),days=Math.min(2,s.days+(s.lastDay!==day?1:0));
 const offer=!blocked&&days===2&&count===3&&(!s.lastShown||now-s.lastShown>=COOLDOWN);
 return {offer,state:{...s,count:offer?0:count,days:offer?0:days,lastDay:offer?'':day,lastShown:offer?now:s.lastShown}};
}
// Serialize across tabs. If locks or storage are unavailable, the optional nudge stays off.
export async function updateCoffee(change){
 try{
  if(!navigator.locks?.request)return false;
  return await navigator.locks.request(COFFEE_KEY,()=>{
   const current=readState(localStorage.getItem(COFFEE_KEY));
   if(!current||current.optOut)return false;
   const {state,offer}=change(current);
   if(state!==current)localStorage.setItem(COFFEE_KEY,JSON.stringify(state));
   return offer;
  });
 }catch{return false;}
}
