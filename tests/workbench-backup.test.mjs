import test from 'node:test';
import assert from 'node:assert/strict';
import {serializeWorkbenchBackup,validateWorkbenchBackup,MAX_WORKBENCH_BACKUP_BYTES} from '../src/utils/workbenchBackup.js';
const envelope=workbench=>JSON.stringify({format:'kairos-workbench-backup',version:1,workbench});
test('workbench backup round trips empty and ordered configurations',()=>{
 for(const ids of [[],['organizer','study','g17-focus']]){const data={version:1,pinnedModuleIds:ids};assert.deepEqual(validateWorkbenchBackup(serializeWorkbenchBackup(data)),data);}
});
test('restore rejects unknown, duplicate, support and invalid IDs without dropping entries',()=>{
 for(const ids of [['missing'],['study','study'],['help-center'],[null],['__proto__']]) assert.throws(()=>validateWorkbenchBackup(envelope({version:1,pinnedModuleIds:ids})));
});
test('wrong file, unsupported versions and malformed structures are rejected',()=>{
 for(const raw of ['null','{broken','[]',JSON.stringify({format:'kairos-backup',version:1,projects:[]}),envelope({version:2,pinnedModuleIds:[]}),envelope({version:1,pinnedModuleIds:'study'}),JSON.stringify({format:'kairos-workbench-backup',version:2,workbench:{version:1,pinnedModuleIds:[]}})])assert.throws(()=>validateWorkbenchBackup(raw));
});
test('backup restore allowlists configuration fields and does not mutate input',()=>{
 const data={version:1,pinnedModuleIds:['study'],license:true};const raw=JSON.parse(serializeWorkbenchBackup(data));assert.deepEqual(raw.workbench,{version:1,pinnedModuleIds:['study']});assert.equal(data.license,true);
 raw.workbench.storage={'arbitrary-key':'secret'};assert.deepEqual(validateWorkbenchBackup(JSON.stringify(raw)),{version:1,pinnedModuleIds:['study']});
});
test('oversized files are rejected before parsing and invalid export is blocked',()=>{
 assert.throws(()=>validateWorkbenchBackup(' '.repeat(MAX_WORKBENCH_BACKUP_BYTES+1)));assert.throws(()=>serializeWorkbenchBackup({version:9,pinnedModuleIds:[]}));
});
test('retired tool shortcuts are excluded from restored legacy backups',()=>assert.deepEqual(validateWorkbenchBackup(envelope({version:1,pinnedModuleIds:['g20-prompt','inspection','study']})).pinnedModuleIds,['study']));
