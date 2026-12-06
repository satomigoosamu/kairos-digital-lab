import test from 'node:test';
import assert from 'node:assert/strict';
import {parseQuestionsFromJson as parse} from '../src/utils/pdfParserCore.js';
const q={id:'synthetic-bom',question:'Invented?',options:['Alpha','Beta'],answerIndex:1};
test('one leading BOM permits otherwise valid array and questions-envelope JSON',()=>{for(const value of [[q],{questions:[q]}])assert.deepEqual(parse('\uFEFF'+JSON.stringify(value)),parse(JSON.stringify(value)));});
test('BOM handling preserves internal question and option content',()=>{const value={...q,question:'Alpha\uFEFFBeta?',options:['One\uFEFFTwo','Other']};const actual=parse('\uFEFF'+JSON.stringify([value]))[0];assert.equal(actual.question,value.question);assert.deepEqual(actual.options,value.options);});
test('leading BOM does not bypass answer validation or repair malformed JSON',()=>{for(const raw of [JSON.stringify([{...q,answerIndex:9}]),JSON.stringify([{...q,answerIndex:null}]),JSON.stringify([q,{...q,id:'second',answerIndex:undefined}]),'{broken','\uFEFF'+JSON.stringify([q])])assert.throws(()=>parse('\uFEFF'+raw));});
