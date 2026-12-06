import {createVersionedStorage} from '../../utils/versionedStorage.js';
import {DEFAULT_PINNED,categoryById,unitById} from './unitDefinitions.js';
import {convert,PRECISIONS} from './conversionCore.js';
export const STORAGE_KEY='kairos.g18.converter.v1';
export const defaults=()=>({version:1,pinned:[...DEFAULT_PINNED],shortcuts:[],history:[],precision:4});
const validRef=r=>['gauge','absolute','differential'].includes(r);
export const validPair=p=>!!(p&&typeof p==='object'&&unitById(p.category,p.from)&&unitById(p.category,p.to)&&validRef(p.reference));
export const pairKey=p=>JSON.stringify([p.category,p.from,p.to,p.reference]);
export function sanitize(data){
 const d=defaults();if(!data||data.version!==1||typeof data!=='object')return d;
 if(Array.isArray(data.pinned))d.pinned=[...new Set(data.pinned.filter(id=>typeof id==='string'&&categoryById(id)))];
 if(PRECISIONS.includes(data.precision))d.precision=data.precision;
 if(Array.isArray(data.shortcuts)){const seen=new Set();for(const p of data.shortcuts){if(validPair(p)&&!seen.has(pairKey(p))){seen.add(pairKey(p));d.shortcuts.push({category:p.category,from:p.from,to:p.to,reference:p.reference});}}}
 if(Array.isArray(data.history)){for(const h of data.history){if(d.history.length===20)break;if(validPair(h)&&typeof h.raw==='string'&&typeof h.at==='number'&&Number.isFinite(h.at)&&h.at>=0&&h.at<=8640000000000000&&convert(h.category,h.from,h.to,h.raw,h.reference).ok)d.history.push({category:h.category,from:h.from,to:h.to,reference:h.reference,raw:h.raw,at:h.at});}}
 return d;
}
// Loading rejects unknown versions; explicit saves retain the legacy sanitize policy.
const reader=createVersionedStorage({key:STORAGE_KEY,defaults,normalize:data=>data?.version===1?sanitize(data):null});
const writer=createVersionedStorage({key:STORAGE_KEY,defaults,normalize:sanitize});
export function load(storage){
 const {data,status}=reader.read(storage);
 return {data,warning:status==='invalid'?'本機設定版本不相容，暫用預設；下一次儲存會更新。'
  :status==='unavailable'?'無法讀取本機設定，暫用預設配置。':''};
}
export function save(storage,data){return writer.write(storage,data);}
export function addShortcut(data,p){if(!validPair(p)||data.shortcuts.some(s=>pairKey(s)===pairKey(p)))return data;return {...data,shortcuts:[...data.shortcuts,p]};}
export function addHistory(data,p,raw,at=Date.now()){if(!validPair(p)||!convert(p.category,p.from,p.to,raw,p.reference).ok||!Number.isFinite(at)||at<0||at>8640000000000000)return data;return {...data,history:[{...p,raw,at},...data.history].slice(0,20)};}
export function movePinned(pinned,index,step){if(!Number.isInteger(index)||![-1,1].includes(step)||index<0||index>=pinned.length||index+step<0||index+step>=pinned.length)return pinned;const next=[...pinned];[next[index],next[index+step]]=[next[index+step],next[index]];return next;}
