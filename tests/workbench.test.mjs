import test from 'node:test';
import assert from 'node:assert/strict';
import { WORKBENCH_KEY, WORKBENCH_MODULES, defaultWorkbench, normalizeWorkbench, loadWorkbench, saveWorkbench } from '../src/utils/workbenchPreferences.js';
const memory = value => { const items = new Map(value === undefined ? [] : [[WORKBENCH_KEY, value]]); return {getItem:key=>items.get(key) ?? null,setItem:(key,value)=>items.set(key,value),items}; };
test('missing preferences use independent defaults without writing storage', () => {
  const s = memory();const first=loadWorkbench(s);first.data.pinnedModuleIds.pop();
  assert.equal(s.items.size, 0);assert.equal(defaultWorkbench().pinnedModuleIds.length, 4);
});
test('only known workspace modules survive, order is stable and duplicates removed', () => {
  assert.deepEqual(normalizeWorkbench({version:1,pinnedModuleIds:['g20-prompt','help-center','missing','g20-prompt',null,'study']}), {version:1,pinnedModuleIds:['g20-prompt','study']});
});
test('empty and all-tools workbenches round-trip without imposing a tool limit', () => {
  for (const ids of [[], WORKBENCH_MODULES.map(m=>m.id)]) {
    const s=memory();assert.equal(saveWorkbench(s,{version:1,pinnedModuleIds:ids}),true);
    assert.deepEqual(loadWorkbench(s).data.pinnedModuleIds,ids);
  }
});
test('corrupt and future settings fall back without overwriting raw data', () => {
  for (const raw of ['{broken',JSON.stringify({version:9,pinnedModuleIds:['study']}),JSON.stringify({version:1,pinnedModuleIds:'study'})]) {
    const s=memory(raw);assert.deepEqual(loadWorkbench(s).data,defaultWorkbench());assert.ok(loadWorkbench(s).warning);assert.equal(s.getItem(WORKBENCH_KEY),raw);
  }
});
test('denied reads and quota errors are handled without false success', () => {
  const s={getItem(){throw new Error('denied');},setItem(){throw new Error('quota');}};
  assert.ok(loadWorkbench(s).warning);assert.equal(saveWorkbench(s,defaultWorkbench()),false);assert.equal(saveWorkbench(memory(),{version:2}),false);
});

import { WORKBENCH_PRESETS, toggleWorkbenchModule, moveWorkbenchModule, workbenchPreset } from '../src/utils/workbenchPreferences.js';
test('move reorders one step without mutating input and respects boundaries',()=>{
 const data={version:1,pinnedModuleIds:['study','g20-prompt','g17-focus']};
 assert.deepEqual(moveWorkbenchModule(data,'g20-prompt',-1).pinnedModuleIds,['g20-prompt','study','g17-focus']);
 assert.deepEqual(moveWorkbenchModule(data,'g20-prompt',1).pinnedModuleIds,['study','g17-focus','g20-prompt']);
 for(const [id,step] of [['study',-1],['g17-focus',1],['missing',1],['study',3]]) assert.deepEqual(moveWorkbenchModule(data,id,step),data);
 assert.deepEqual(data.pinnedModuleIds,['study','g20-prompt','g17-focus']);
});
test('remove and re-add changes shortcuts only and appends without duplicates',()=>{
 const data={version:1,pinnedModuleIds:['study','g17-focus']};
 const removed=toggleWorkbenchModule(data,'study');assert.deepEqual(removed.pinnedModuleIds,['g17-focus']);
 assert.deepEqual(toggleWorkbenchModule(removed,'study').pinnedModuleIds,['g17-focus','study']);
 assert.deepEqual(toggleWorkbenchModule(data,'help-center'),data);
 assert.deepEqual(data.pinnedModuleIds,['study','g17-focus']);
});
test('presets contain known free tools only, return independent copies and reject unknown IDs',()=>{
 for(const preset of WORKBENCH_PRESETS){
  const first=workbenchPreset(preset.id);assert.deepEqual(normalizeWorkbench(first),first);
  assert.equal(new Set(first.pinnedModuleIds).size,first.pinnedModuleIds.length);
  first.pinnedModuleIds.pop();assert.equal(workbenchPreset(preset.id).pinnedModuleIds.length,preset.ids.length);
 }
 assert.equal(workbenchPreset('custom'),null);assert.equal(workbenchPreset('unknown'),null);
});
test('reordered preferences retain version one compatibility across saving and reloading',()=>{
 const store=memory();const data=moveWorkbenchModule(defaultWorkbench(),'g17-focus',-1);
 assert.equal(saveWorkbench(store,data),true);assert.deepEqual(loadWorkbench(store).data,data);
});
