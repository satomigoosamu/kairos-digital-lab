import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES, CATEGORIES, NAVIGATION, validateRegistry, getModule, modulesForDomain } from '../src/registry/moduleRegistry.js';
test('registry rejects conflicting IDs and navigation entries', () => {
  assert.throws(() => validateRegistry([...MODULES, MODULES[0]]), /duplicate module ID/);
  assert.throws(() => validateRegistry([...MODULES, {...MODULES[0], id:'another-study'}]), /Duplicate entry/);
});
test('registry rejects unknown categories, entries and lifecycle contracts', () => {
  for (const patch of [{categoryId:'missing'}, {legacyEntry:{domain:'missing',toolId:null}}, {lifecycle:'unmount-everything'}]) {
    assert.throws(() => validateRegistry([{...MODULES[0],...patch}]));
  }
});
test('legacy entry compatibility preserves tools, order and free access', () => {
  assert.deepEqual(NAVIGATION.map(n=>n.id), ['study','engineering','ai','focus']);
  assert.deepEqual(modulesForDomain('engineering').map(m=>m.legacyEntry.toolId), ['legacy','converter','calculator']);
  assert.deepEqual(modulesForDomain('ai').map(m=>m.legacyEntry.toolId), ['question-bank','prompt']);
  assert.equal(getModule('g17-focus').lifecycle, 'keep-mounted');
  assert.equal(getModule('help-center').surface, 'global-support');
  assert.equal(CATEGORIES.length, 6);
  assert.ok(MODULES.every(m=>m.access==='free'));
  assert.equal(getModule('unknown'), undefined);
});
test('backup descriptors distinguish project data from local-only settings', () => {
  assert.equal(getModule('study').storage.find(s=>s.kind==='indexedDB').backup, true);
  assert.equal(getModule('study').storage.find(s=>s.kind==='localStorage').backup, false);
  assert.equal(getModule('g18-converter').storage[0].backup, false);
});
