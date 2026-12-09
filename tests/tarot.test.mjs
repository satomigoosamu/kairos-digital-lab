import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, deal } from '../src/modules/tarot/deck.mjs';
import { resolveDirectEntry } from '../src/registry/directEntry.mjs';
import { searchModules } from '../src/registry/moduleCatalog.js';

test('tarot has 22 distinct original card prompts and a public category',()=>{
 assert.equal(CARDS.length,22);
 assert.equal(new Set(CARDS.map(c=>c.name)).size,22);
 assert.equal(new Set(CARDS.map(c=>c.prompt)).size,22);
 assert.deepEqual(searchModules('免費 塔羅','fortune').map(m=>m.id),['tarot']);
 assert.equal(resolveDirectEntry('#tool/tarot').launch.catalogReturn.sectionId,'fortune');
 assert.equal(resolveDirectEntry('#tool/tarot/future'),null);
});
test('one hand deals five unique cards, leaves the deck unchanged and avoids modulo bias',()=>{
 const before=CARDS.map(c=>c.name);
 const steps=[4294967295,0,0,0,0,0];
 const next=()=>{assert.ok(steps.length);return steps.shift();};
 const hand=deal(next);
 assert.equal(steps.length,0,'values outside the divisible range are retried');
 assert.equal(hand.length,5);
 assert.equal(new Set(hand).size,5);
 assert.deepEqual(CARDS.map(c=>c.name),before);
 assert.throws(()=>deal(()=>NaN),RangeError);
 assert.throws(()=>deal(()=>4294967295),RangeError,'failure cannot spin forever');
});
