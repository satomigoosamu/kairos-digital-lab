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
