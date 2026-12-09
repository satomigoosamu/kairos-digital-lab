import assert from 'node:assert/strict';
import test from 'node:test';
import {countDownload,freshState,readState,COOLDOWN} from '../src/modules/coffee/coffee.mjs';
const day=86400000, end=new Date(2026,11,9,20).valueOf(), start=end-day;
const step=(s,now,blocked=false)=>countDownload(s,now,blocked);
test('three downloads across two local dates, no first-day prompt',()=>{
 let s=freshState();
 for(let i=0;i<4;i++){const r=step(s,start+i);assert.equal(r.offer,false);s=r.state;}
 const r=step(s,end);assert.equal(r.offer,true);assert.equal(r.state.lastShown,end);
 assert.equal(r.state.count,0);
});
test('third download on second date may show; blocked flow waits for next download',()=>{
 let s=step(freshState(),start).state;s=step(s,end).state;
 const blocked=step(s,end+1,true);assert.equal(blocked.offer,false);
 assert.equal(step(blocked.state,end+2).offer,true);
});
test('rolling thirty-day cooldown, then a new eligible download',()=>{
 let s=step(step(step(freshState(),start).state,start+1).state,end).state;
 assert.equal(step(s,end+COOLDOWN,false).offer,false);
 s=step(step(s,end+2).state,end+day).state;
 assert.equal(step(s,end+COOLDOWN-1).offer,false);
 assert.equal(step(s,end+COOLDOWN).offer,true);
});
test('opt-out and invalid persisted data fail closed',()=>{
 const s={...freshState(),optOut:true};
 assert.deepEqual(step(s,end),{state:s,offer:false});
 for(const raw of ['{}','{','{"count":100}',JSON.stringify({...freshState(),lastShown:-1}),JSON.stringify({...freshState(),count:1})])assert.equal(readState(raw),null);
 assert.deepEqual(readState(null),freshState());
});
test('a backwards date does not count or rearm a reminder',()=>{
 const s=step(freshState(),end).state;
 assert.equal(step(s,start).state,s);
});
