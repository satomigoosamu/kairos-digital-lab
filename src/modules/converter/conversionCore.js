import {categoryById,unitById} from './unitDefinitions.js';
const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
export const PRECISIONS = Object.freeze([2,4,6,8]);
export function parseInput(raw) {
 if (typeof raw !== 'string' || raw.length>128 || !numeric.test(raw.trim())) return {ok:false,error:'請輸入有效十進位數值（可用科學記號）。'};
 const value=Number(raw);
 if(!Number.isFinite(value)) return {ok:false,error:'數值超出可運算範圍。'};
 if(value===0 && /[1-9]/.test(raw.split(/[eE]/)[0])) return {ok:false,error:'數值過小，超出可運算精度。'};
 return {ok:true,value};
}
const fail=error=>({ok:false,error});
const zero={C:-273.15,F:-459.67,K:0};
// Offset conversion uses direct formulas to reduce cancellation at ordinary temperatures.
export function convert(category,from,to,raw,pressureReference='gauge') {
 const c=categoryById(category), a=unitById(category,from), b=unitById(category,to);
 if(!c||!a||!b) return fail('換算類別或單位不相容。');
 const parsed=parseInput(raw); if(!parsed.ok)return parsed;
 const n=parsed.value;
 if(category==='pressure'&&!['gauge','absolute','differential'].includes(pressureReference))return fail('壓力基準無效。');
 if(category==='temperature'&&n<zero[from])return fail('溫度不可低於絕對零度。');
 if(n<0&&(!c.negative||(category==='pressure'&&pressureReference==='absolute')))return fail('此物理量不接受負值。');
 let value;
 if(from===to) value=n;
 else if(category==='temperature') {
  if(n===zero[from]) value=zero[to];
  else if(from==='C')value=to==='F'?n*1.8+32:n+273.15;
  else if(from==='F')value=to==='C'?(n-32)/1.8:(n+459.67)/1.8;
  else value=to==='C'?n-273.15:n*1.8-459.67;
  if(value<zero[to]) value=zero[to]; // guard tiny binary rounding at the boundary after valid input
 } else {
  value=n*(a.factor/b.factor);
  if(n!==0&&(value===0||Math.abs(value)<2.2250738585072014e-308))return fail('換算結果過小，超出可靠浮點範圍。');
 }
 if(!Number.isFinite(value))return fail('換算結果溢位，請縮小數值。');
 return {ok:true,value:Object.is(value,-0)?0:value};
}
export function formatValue(value,precision=4) {
 if(!Number.isFinite(value)||!PRECISIONS.includes(precision))return '—';
 const a=Math.abs(value);
 if(a!==0&&(a<10**(-precision)||a>=1e12))return value.toExponential(precision);
 return value.toFixed(precision).replace(/(\.\d*?[1-9])0+$|\.0+$/,'$1');
}
export function formula(category,from,to) {
 const a=unitById(category,from),b=unitById(category,to);if(!a||!b)return '';
 if(from===to)return '輸出 = 輸入';
 if(category==='temperature')return ({'C:F':'°F = °C × 9/5 + 32','F:C':'°C = (°F − 32) × 5/9','C:K':'K = °C + 273.15','K:C':'°C = K − 273.15','F:K':'K = (°F + 459.67) × 5/9','K:F':'°F = K × 9/5 − 459.67'})[`${from}:${to}`];
 return `輸出 = 輸入 × ${Number((a.factor/b.factor).toPrecision(12))}`;
}
export function matchesCategory(c,query) {
 const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
 const q=normalize(query.trim());return !q||normalize([c.label,c.en,...c.units.flatMap(u=>[u.id,u.label,u.aliases])].join(' ')).includes(q);
}
