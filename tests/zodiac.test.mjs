import test from 'node:test';
import assert from 'node:assert/strict';
import {signs,topics,readingFor} from '../public/zodiac/readings.mjs';
import {getModule} from '../src/registry/moduleRegistry.js';
import {resolveDirectEntry} from '../src/registry/directEntry.mjs';
import {searchModules} from '../src/registry/moduleCatalog.js';

test('all 12 signs have distinct original copy for both periods and three topics',()=>{
 assert.equal(signs.length,12);
 assert.equal(new Set(signs.map(s=>s.id)).size,12);
 assert.equal(new Set(signs.map(s=>s.glyph)).size,12);
 assert.deepEqual(Object.keys(topics),['general','love','work']);
 const texts=new Set();
 for(const {id} of signs){
  for(const topic of Object.keys(topics)){
   for(const period of ['today','week']){
    const r=readingFor(id,topic,period);
    assert.ok(r?.text.length>=12);
    assert.equal(r.period,period);
    texts.add(r.text);
   }
  }
 }
 assert.equal(texts.size,72);
});
test('unknown and inherited identifiers cannot produce a reading',()=>{
 for(const i of ['__proto__','constructor','not-a-sign','',null]) assert.equal(readingFor(i,'general','today'),null);
 assert.equal(readingFor('aries','__proto__','today'),null);
 assert.equal(readingFor('aries','general','today/subpath'),null);
});
test('the free zero-storage tool is discoverable under Fortune without replacing Tarot',()=>{
 assert.deepEqual(searchModules('','fortune').map(m=>m.id),['tarot','zodiac']);
 assert.deepEqual(searchModules('12 星座','fortune').map(m=>m.id),['zodiac']);
 assert.deepEqual(searchModules('免費 塔羅','fortune').map(m=>m.id),['tarot']);
 assert.strictEqual(getModule('zodiac').access,'free');
 assert.deepEqual(getModule('zodiac').storage,[]);
 assert.equal(resolveDirectEntry('#tool/zodiac').staticPage,'/zodiac/');
 assert.equal(resolveDirectEntry('#tool/zodiac/unknown'),null);
});

test('editorial issues roll over at Taipei midnight, and weekly issues at Monday', async()=>{
 const {editionFor}=await import('../public/zodiac/editions.mjs');
 const on=s=>editionFor('work',new Date(s));
 const prev=on('2026-12-13T15:59:59.999Z'),next=on('2026-12-13T16:00:00Z');
 assert.equal(prev.date,'2026-12-13');
 assert.equal(next.date,'2026-12-14');
 assert.equal(prev.monday,'2026-12-07');
 assert.equal(next.monday,'2026-12-14');
 assert.notEqual(next.day.headline,prev.day.headline);
 assert.notDeepEqual(next.week,prev.week);
 assert.deepEqual(next.week,on('2026-12-17T08:00:00Z').week);
 assert.equal(on('2026-12-27T15:59:59Z').sunday,'2026-12-27');
 const expired=on('2026-12-27T16:00:00Z');
 assert.equal(expired.day,null);
 assert.equal(expired.week,null);
 assert.equal(editionFor('unknown'),null);
});

test('every scheduled day has a distinct letter and each topic has a concrete action',async()=>{
 const {editionFor}=await import('../public/zodiac/editions.mjs');
 const headlines=new Set();
 for(let i=12;i<=27;i++){
  const instant=new Date(Date.UTC(2026,11,i));
  const [g,l,w]=['general','love','work'].map(topic=>editionFor(topic,instant));
  headlines.add(g.day.headline);
  assert.equal(new Set([g,l,w].map(r=>r.day.action)).size,3);
  for(const r of [g,l,w])assert.equal(new Set(r.week).size,3);
 }
 assert.equal(headlines.size,16);
});

test('combined letters and scenes are dated, distinct, and sign openings cover both views',async()=>{
 const {overviewFor}=await import('../public/zodiac/editions.mjs');
 const {signOpening}=await import('../public/zodiac/readings.mjs');
 const allDays=Array.from({length:16},(_,n)=>overviewFor(new Date(Date.UTC(2026,11,12+n))));
 assert.equal(new Set(allDays.map(x=>x.day.action)).size,16);
 assert.equal(new Set(allDays.map(x=>JSON.stringify(x.week))).size,3);
 assert.deepEqual(overviewFor(new Date('2026-12-27T16:00:00Z')).day,null);
 assert.deepEqual(overviewFor(new Date('2026-12-27T16:00:00Z')).week,null);
 for(const period of ['today','week']){
  const openings=signs.map(s=>signOpening(s.id,period));
  assert.equal(new Set(openings).size,12);
  assert(openings.every(Boolean));
 }
 assert.equal(signOpening('__proto__','today'),'');
});

test('wheel turn stays continuous across the angular seam',async()=>{
 const {angleDelta}=await import('../public/zodiac/wheel.mjs');
 assert.equal(angleDelta(179,-179),2);
 assert.equal(angleDelta(-179,179),-2);
 assert.equal(angleDelta(0,0),0);
 assert.equal(angleDelta(-90,0),90);
});
