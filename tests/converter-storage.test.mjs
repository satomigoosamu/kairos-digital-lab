import test from 'node:test';
import assert from 'node:assert/strict';
import {STORAGE_KEY,defaults,load,save} from '../src/modules/converter/converterStorage.js';
const memory=raw=>{const map=new Map([[STORAGE_KEY,raw],['other','untouched']]);return{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};};
const pair={category:'pressure',from:'Pa',to:'kPa',reference:'absolute'};
test('valid converter settings read without rewriting and round trip unchanged',()=>{
 for(const precision of [2,4,6,8])for(const pinned of [[],['temperature','pressure']]){
 const data={version:1,pinned,precision,shortcuts:[pair],history:[{...pair,raw:'1250',at:1}]};const raw=' '+JSON.stringify(data)+' ';const s=memory(raw);assert.deepEqual(load(s),{data,warning:''});assert.equal(s.getItem(STORAGE_KEY),raw);assert.equal(save(s,data),true);assert.deepEqual(load(s).data,data);assert.equal(s.getItem('other'),'untouched');}
});
test('partial corruption is sanitized only in memory until an explicit save',()=>{
 const data={version:1,pinned:['pressure','unknown','pressure'],precision:3,shortcuts:[pair,pair,{...pair,to:'C'}],history:[{...pair,raw:'1250',at:1},{...pair,raw:'-1',at:2}]};const raw=JSON.stringify(data);const s=memory(raw);const read=load(s);assert.equal(read.warning,'');assert.deepEqual(read.data,{version:1,pinned:['pressure'],precision:4,shortcuts:[pair],history:[{...pair,raw:'1250',at:1}]});assert.equal(s.getItem(STORAGE_KEY),raw);assert.equal(save(s,read.data),true);assert.deepEqual(JSON.parse(s.getItem(STORAGE_KEY)),read.data);
});
test('history keeps the first twenty valid entries without automatic writes',()=>{
 const history=[{...pair,raw:'invalid',at:0},...Array.from({length:25},(_,i)=>({...pair,raw:String(i),at:i+1}))];const raw=JSON.stringify({...defaults(),history});const s=memory(raw);assert.deepEqual(load(s).data.history,history.slice(1,21));assert.equal(s.getItem(STORAGE_KEY),raw);
});
test('unknown versions and malformed JSON retain separate warnings and exact bytes',()=>{
 for(const raw of ['null','[]','{"version":2,"future":true}']){const s=memory(raw);assert.deepEqual(load(s).data,defaults());assert.equal(load(s).warning,'本機設定版本不相容，暫用預設；下一次儲存會更新。');assert.equal(s.getItem(STORAGE_KEY),raw);}
 const s=memory('{bad');assert.equal(load(s).warning,'無法讀取本機設定，暫用預設配置。');assert.equal(s.getItem(STORAGE_KEY),'{bad');assert.equal(load({getItem(){throw Error('denied');}}).warning,'無法讀取本機設定，暫用預設配置。');
});
test('explicit invalid-version save retains legacy default replacement, quota permits retry',()=>{
 const raw='{"version":9,"future":true}';const s=memory(raw);const set=s.setItem;s.setItem=()=>{throw Error('quota');};assert.equal(save(s,{version:9}),false);assert.equal(s.getItem(STORAGE_KEY),raw);s.setItem=set;assert.equal(save(s,{version:9}),true);assert.deepEqual(JSON.parse(s.getItem(STORAGE_KEY)),defaults());assert.equal(s.getItem('other'),'untouched');
});
test('missing settings produce independent defaults without touching storage',()=>{const s=memory(null);const first=load(s);first.data.pinned.length=0;assert.deepEqual(load(s),{data:defaults(),warning:''});assert.equal(s.getItem(STORAGE_KEY),null);});
