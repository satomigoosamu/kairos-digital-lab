import test from 'node:test';
import assert from 'node:assert/strict';
import {parseQuestionsWithDiagnostics as text,parseSpatialTablePages as spatial} from '../src/utils/pdfParserCore.js';
const lines=['1. Synthetic color? (A) Amber (B) Blue','2. Synthetic shape? (A) Arc (B) Box','答案表','1. B 2. A'];
for(const [name,separator] of [['LF','\n'],['CRLF','\r\n'],['CR','\r']])test(`text matrix ${name}: answer-table import keeps exact stems, options, numbers and answers`,()=>{const result=text(lines.join(separator));assert.equal(result.blocked,false);assert.deepEqual(result.questions.map(q=>[q.sourceNumber,q.question,q.options,q.answerIndex]),[[1,'Synthetic color?',['Amber','Blue'],1],[2,'Synthetic shape?',['Arc','Box'],0]]);});
test('mixed CR/LF/CRLF boundaries remain equivalent',()=>{const r=text(lines[0]+'\r'+lines[1]+'\r\n'+lines[2]+'\n'+lines[3]);assert.equal(r.blocked,false);assert.deepEqual(r.questions.map(q=>q.answerIndex),[1,0]);});
for(const [name,source] of [
 ['missing question number',['1. Synthetic? (A) One (B) Two 答案: A','3. Other? (A) One (B) Two 答案: B']],
 ['duplicate question',['1. Synthetic? (A) One (B) Two 答案: A','1. Other? (A) One (B) Two 答案: B']],
 ['conflicting answers',['1. Synthetic? (A) One (B) Two 答案: A','答案表','1. B']],
 ['invalid answer table',['1. Synthetic? (A) One (B) Two','答案表','1. AB']],
 ['no identifiable questions',['Synthetic unnumbered content']],
])test(`text CR matrix blocks ${name}`,()=>assert.equal(text(source.join('\r')).blocked,true));
const item=(str,x,y)=>({str,x,y,width:10});const head=[item('Item',20,560),item('content',60,560),item('Ans',360,560)];const page=(items,pageNum=1)=>({width:800,height:600,pageNum,items});const row=[item('1',22,500),item('Synthetic statement.',60,500),item('O',365,500)];
test('spatial matrix accepts a simple complete table',()=>{const r=spatial([page([...head,...row])]);assert.equal(r.blocked,false);assert.equal(r.questions.length,1);assert.equal(r.questions[0].answerIndex,0);});
for(const [name,items] of [['empty page',[]],['headerless continuation',[item('Synthetic continuation without anchor',60,500)]]])test(`spatial matrix blocks ${name} after a valid page`,()=>{const r=spatial([page([...head,...row]),page(items,2)]);assert.equal(r.blocked,true);assert.equal(r.questions.length,1);assert.match(r.warnings.join(''),/第 2 頁/);});
test('headerless PDF delegates to text parsing rather than claiming a table',()=>assert.equal(spatial([page([item('1. Synthetic? (A) One (B) Two Answer: A',20,500)])]),null));
