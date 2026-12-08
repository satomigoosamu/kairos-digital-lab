import test from 'node:test';
import assert from 'node:assert/strict';
import {WORKBENCH_KEY,loadWorkbench,saveWorkbench} from '../src/utils/workbenchPreferences.js';
import {PREFS_KEY,readPreferences,writePreferences} from '../src/utils/preferences.js';
import {STORAGE_KEY,load,save} from '../src/modules/converter/converterStorage.js';
import {serializeWorkbenchBackup,validateWorkbenchBackup} from '../src/utils/workbenchBackup.js';
import {serializePreferencesBackup,validatePreferencesBackup} from '../src/utils/preferencesBackup.js';
import {serializeConverterBackup,validateConverterBackup} from '../src/modules/converter/converterBackup.js';
// These are synthetic legacy-format fixtures, not real user data or old executable snapshots.
const cases=[
 {name:'workbench',key:WORKBENCH_KEY,read:loadWorkbench,write:saveWorkbench,valid:{version:1,pinnedModuleIds:['organizer','study']},changed:{version:1,pinnedModuleIds:[]},unsupported:{version:9,pinnedModuleIds:['study']},invalid:{version:1,pinnedModuleIds:'study'},export:serializeWorkbenchBackup,validate:validateWorkbenchBackup},
 {name:'preferences',key:PREFS_KEY,read:readPreferences,write:writePreferences,valid:{darkMode:false,activeDomain:'focus',activeTabId:'synthetic-local'},changed:{darkMode:true,activeDomain:'catalog',activeTabId:'synthetic-local'},unsupported:{darkMode:false,activeDomain:'future-page'},invalid:{darkMode:'false'},export:serializePreferencesBackup,validate:validatePreferencesBackup},
 {name:'converter',key:STORAGE_KEY,read:load,write:save,valid:{version:1,pinned:['temperature'],shortcuts:[],history:[],precision:8},changed:{version:1,pinned:[],shortcuts:[],history:[],precision:2},unsupported:{version:9,pinned:['pressure']},invalid:null,export:serializeConverterBackup,validate:validateConverterBackup},
];
function memory(focus,raw){
 const values=new Map(cases.map(c=>[c.key,' '+JSON.stringify(c.valid)+' ']));
 values.set('kairos_session_v1:synthetic-local','synthetic-independent-session');values.set('unrelated','untouched');
 if(raw===null)values.delete(focus);else values.set(focus,raw);
 let writes=0,denied=false;
 return {getItem:k=>values.get(k)??null,setItem(k,v){if(denied)throw Error('quota');values.set(k,v);writes++;},snapshot:()=>Object.fromEntries(values),writes:()=>writes,deny:value=>{denied=value;}};
}
for(const c of cases){
 test(`${c.name}: repeated upgrade/no-op reads retain legacy bytes and all other keys`,()=>{
  const raw=' '+JSON.stringify(c.valid)+' ';const s=memory(c.key,raw),before=s.snapshot();for(let i=0;i<3;i++)assert.deepEqual(c.read(s),{data:c.valid,warning:''});assert.deepEqual(s.snapshot(),before);assert.equal(s.writes(),0);
 });
 test(`${c.name}: missing, broken, unsupported and invalid reads never persist fallback`,()=>{
  for(const raw of [null,'{broken',JSON.stringify(c.unsupported),JSON.stringify(c.invalid)]){
   const s=memory(c.key,raw),before=s.snapshot();const result=c.read(s);assert.ok(result.data);if(raw!==null)assert.ok(result.warning);assert.deepEqual(s.snapshot(),before);assert.equal(s.writes(),0);
  }
 });
 test(`${c.name}: rejected storage leaves every key intact, retry commits only target`,()=>{
  const s=memory(c.key,JSON.stringify(c.valid)),before=s.snapshot();s.deny(true);assert.equal(c.write(s,c.changed),false);assert.deepEqual(s.snapshot(),before);assert.equal(s.writes(),0);s.deny(false);assert.equal(c.write(s,c.changed),true);assert.deepEqual(c.read(s).data,c.changed);assert.equal(s.writes(),1);const after=s.snapshot();delete before[c.key];delete after[c.key];assert.deepEqual(after,before);
 });
 test(`${c.name}: pre-change portable backup can restore configuration after explicit change`,()=>{
  const s=memory(c.key,JSON.stringify(c.valid));const backup=c.export(c.read(s).data);assert.equal(c.write(s,c.changed),true);const restored=c.validate(backup);assert.equal(c.write(s,restored),true);assert.deepEqual(c.read(s).data,c.valid);
 });
 test(`${c.name}: unsupported backup version fails before any storage mutation`,()=>{
  const s=memory(c.key,JSON.stringify(c.valid)),before=s.snapshot();const data=JSON.parse(c.export(c.valid));data.version=99;assert.throws(()=>c.validate(JSON.stringify(data)));assert.deepEqual(s.snapshot(),before);assert.equal(s.writes(),0);
 });
}
