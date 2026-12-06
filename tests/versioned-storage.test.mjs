import test from 'node:test';
import assert from 'node:assert/strict';
import { createVersionedStorage } from '../src/utils/versionedStorage.js';
const adapter = createVersionedStorage({ key:'settings', defaults:()=>({version:1,ids:[]}), normalize:v=>v?.version===1 && Array.isArray(v.ids) ? {version:1,ids:[...v.ids]} : null });
const memory = raw => { const values=new Map([['settings',raw],['other','untouched']]);return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),values}; };
test('reads preserve malformed and unsupported bytes and never touch other keys',()=>{
 for(const raw of ['{broken','null','{"version":2,"ids":[]}','{"version":1,"ids":null}']){
  const s=memory(raw);assert.notEqual(adapter.read(s).status,'ready');assert.equal(s.getItem('settings'),raw);assert.equal(s.getItem('other'),'untouched');
 }
});
test('missing defaults are fresh and valid legacy bytes stay unchanged until explicit save',()=>{
 const s=memory(null);const first=adapter.read(s);first.data.ids.push('x');assert.deepEqual(adapter.read(s).data.ids,[]);assert.equal(s.getItem('settings'),null);
 const raw=' { "version": 1, "ids": ["b","a"] } ';const old=memory(raw);assert.equal(adapter.read(old).status,'ready');assert.equal(old.getItem('settings'),raw);
 assert.equal(adapter.write(old,adapter.read(old).data),true);assert.deepEqual(JSON.parse(old.getItem('settings')).ids,['b','a']);assert.equal(old.getItem('other'),'untouched');
});
test('validation and serialization fail before any storage write',()=>{
 let writes=0;const s={setItem(){writes++;}};assert.equal(adapter.write(s,{version:9}),false);
 const cyclic=[];cyclic.push(cyclic);assert.equal(adapter.write(s,{version:1,ids:cyclic}),false);assert.equal(writes,0);
});
test('quota failure preserves previous bytes and denied reads report unavailable',()=>{
 const raw='{"version":1,"ids":["old"]}';const s=memory(raw);s.setItem=()=>{throw new Error('quota');};assert.equal(adapter.write(s,{version:1,ids:['new']}),false);assert.equal(s.getItem('settings'),raw);
 assert.equal(adapter.read({getItem(){throw new Error('denied');}}).status,'unavailable');
});
