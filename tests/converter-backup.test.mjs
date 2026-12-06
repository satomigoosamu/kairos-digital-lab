import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults} from '../src/modules/converter/converterStorage.js';
import {serializeConverterBackup,validateConverterBackup,validateConverterConfiguration} from '../src/modules/converter/converterBackup.js';
const pair={category:'pressure',from:'Pa',to:'kPa',reference:'absolute'};
const valid=()=>({...defaults(),pinned:['temperature','pressure'],precision:8,shortcuts:[{...pair}],history:[{...pair,raw:'1234',at:1}]});
test('converter backup round trips all settings, order, precision and raw history',()=>{assert.deepEqual(validateConverterBackup(serializeConverterBackup(valid())),valid());assert.deepEqual(validateConverterBackup(serializeConverterBackup({...defaults(),pinned:[]})).pinned,[]);});
test('invalid category, units, references, duplicate pins and shortcuts block whole restore',()=>{
 for(const data of [{...valid(),pinned:['unknown']},{...valid(),pinned:['pressure','pressure']},{...valid(),precision:3},{...valid(),shortcuts:[{...pair,to:'C'}]},{...valid(),shortcuts:[{...pair,reference:'unknown'}]},{...valid(),shortcuts:[pair,pair]},{...valid(),version:2}])assert.throws(()=>validateConverterConfiguration(data));
});
test('invalid or excessive history is not silently dropped or truncated',()=>{
 for(const history of [Array(21).fill({...pair,raw:'1',at:1}),[{...pair,raw:'-1',at:1}],[{...pair,raw:'Infinity',at:1}],[{...pair,raw:'1',at:-1}],[{...pair,raw:'1',at:'1'}],[{category:'temperature',from:'K',to:'C',reference:'gauge',raw:'-1',at:1}]])assert.throws(()=>validateConverterConfiguration({...valid(),history}));
});
test('wrong backup types, versions, malformed JSON and oversize input block restore',()=>{
 for(const raw of ['null','{',JSON.stringify({format:'kairos-workbench-backup',version:1}),JSON.stringify({format:'kairos-converter-backup',version:2,converter:valid()}),' '.repeat(262145)])assert.throws(()=>validateConverterBackup(raw));
});
test('restore allowlists fields, keeps repeated history and does not mutate source',()=>{
 const data=valid();data.authorization=true;data.shortcuts[0].extra='ignored';data.history.push({...data.history[0]});const parsed=validateConverterBackup(serializeConverterBackup(data));assert.equal(parsed.authorization,undefined);assert.equal(parsed.shortcuts[0].extra,undefined);assert.equal(data.shortcuts[0].extra,'ignored');assert.equal(parsed.history.length,2);
});
