import test from 'node:test';
import assert from 'node:assert/strict';
import {getModule, validateRegistry} from '../src/registry/moduleRegistry.js';
import {searchModules} from '../src/registry/moduleCatalog.js';
import {defaultWorkbench, normalizeWorkbench} from '../src/utils/workbenchPreferences.js';

test('Morse is discoverable under learning and uses a separate active-only entry', () => {
  assert.equal(validateRegistry(), true);
  const m = getModule('morse-lab');
  assert.ok(m, 'Morse must be registered');
  assert.equal(m.access, 'free');
  assert.equal(m.lifecycle, 'active-only');
  assert.deepEqual(m.legacyEntry, {domain:'study', toolId:'morse'});
  assert.deepEqual(searchModules('Morse', 'learning').map(x=>x.id), ['morse-lab']);
  assert.deepEqual(searchModules('摩斯', 'engineering'), []);
  assert.deepEqual(getModule('study').legacyEntry, {domain:'study', toolId:null});
});
test('Morse can be pinned without changing defaults or the storage backup contract', () => {
  assert.equal(defaultWorkbench().pinnedModuleIds.includes('morse-lab'), false);
  assert.deepEqual(normalizeWorkbench({version:1,pinnedModuleIds:['study','morse-lab','morse-lab']}).pinnedModuleIds, ['study','morse-lab']);
  assert.deepEqual(getModule('morse-lab').storage, [{kind:'localStorage',key:'kdl.morse.v1',version:1,backup:false}]);
});
