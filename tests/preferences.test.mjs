import test from 'node:test';
import assert from 'node:assert/strict';
import {PREFS_KEY,defaultPreferences,normalizePreferences,readPreferences,writePreferences} from '../src/utils/preferences.js';
const memory=raw=>{const values=new Map([[PREFS_KEY,raw],['other','untouched']]);return{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};};
test('legacy partial settings remain compatible and only known fields survive',()=>{assert.deepEqual(normalizePreferences({darkMode:false,license:true}),{darkMode:false,activeDomain:'study',activeTabId:null});for(const activeDomain of ['study','engineering','ai','focus','workbench','catalog'])assert.equal(normalizePreferences({activeDomain}).activeDomain,activeDomain);});
test('invalid types and navigation cannot become active preferences',()=>{for(const value of [null,[],false,'x',{darkMode:'false'},{activeDomain:'unknown'},{activeTabId:1},{activeTabId:''},{activeTabId:' '},{darkMode:null}])assert.equal(normalizePreferences(value),null);});
test('corrupt reads preserve exact bytes and missing reads never write',()=>{for(const raw of ['{bad','null','[]','{"darkMode":"false"}']){const s=memory(raw);assert.ok(readPreferences(s).warning);assert.deepEqual(readPreferences(s).data,defaultPreferences());assert.equal(s.getItem(PREFS_KEY),raw);}const s=memory(null);assert.equal(readPreferences(s).warning,'');assert.equal(s.getItem(PREFS_KEY),null);});
test('partial updates preserve valid fields and omit arbitrary authorization data',()=>{const s=memory('{"darkMode":false,"activeDomain":"focus","activeTabId":"p","unlock":true}');assert.equal(writePreferences(s,{activeDomain:'catalog'}),true);assert.deepEqual(JSON.parse(s.getItem(PREFS_KEY)),{darkMode:false,activeDomain:'catalog',activeTabId:'p'});assert.equal(s.getItem('other'),'untouched');});
test('invalid writes and quota failures leave stored data unchanged',()=>{const raw='{"darkMode":false}';const s=memory(raw);assert.equal(writePreferences(s,{darkMode:'true'}),false);assert.equal(s.getItem(PREFS_KEY),raw);s.setItem=()=>{throw Error('quota');};assert.equal(writePreferences(s,{activeDomain:'ai'}),false);assert.equal(s.getItem(PREFS_KEY),raw);assert.ok(readPreferences({getItem(){throw Error('denied');}}).warning);});

test('legacy preference matrix reads without rewriting and sequential patches retain values',()=>{
 for(const darkMode of [true,false])for(const activeDomain of ['study','engineering','ai','focus','workbench','catalog'])for(const activeTabId of [null,'project-legacy']){
  const value={darkMode,activeDomain,activeTabId};const raw=' '+JSON.stringify(value)+' ';const s=memory(raw);assert.deepEqual(readPreferences(s),{data:value,warning:''});assert.equal(s.getItem(PREFS_KEY),raw);
  assert.equal(writePreferences(s,{darkMode:!darkMode}),true);assert.equal(writePreferences(s,{activeDomain:'catalog'}),true);assert.deepEqual(readPreferences(s).data,{darkMode:!darkMode,activeDomain:'catalog',activeTabId});assert.equal(s.getItem('other'),'untouched');
 }
});
test('failed adapter writes permit retry without mutation and default objects stay independent',()=>{
 const s=memory('{"darkMode":false,"activeDomain":"focus","activeTabId":"legacy"}');const before=s.getItem(PREFS_KEY);const set=s.setItem;s.setItem=()=>{throw Error('quota');};assert.equal(writePreferences(s,{activeDomain:'ai'}),false);assert.equal(s.getItem(PREFS_KEY),before);s.setItem=set;assert.equal(writePreferences(s,{activeDomain:'ai'}),true);assert.deepEqual(readPreferences(s).data,{darkMode:false,activeDomain:'ai',activeTabId:'legacy'});
 const missing=memory(null);const first=readPreferences(missing);first.data.darkMode=false;assert.equal(readPreferences(missing).data.darkMode,true);assert.equal(missing.getItem(PREFS_KEY),null);
});
