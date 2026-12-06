// All cases are synthetic. No customer question banks, production records or secrets.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildQuestionObject as build, parseQuestionsWithDiagnostics as text, parseQuestionsFromText, parseSpatialTablePages as spatial, parseQuestionsFromJson as json} from '../src/utils/pdfParserCore.js';
import {validateBackup, serializeBackup} from '../src/utils/backup.js';
const q = {id:'synthetic-q1',question:'Invented shape?',options:['Box','Circle'],answerIndex:1};
const p = {id:'synthetic-project',title:'Synthetic',questions:[q],config:{questionCount:1,passingScore:80,shuffle:false},wrongQuestionIds:[],wrongCounts:{}};
const first = '1. Pick? (A) Red (B) Blue';
for (const [name, input] of [
 ['choice suffix belongs to option', '1. Pick? (A) Red (B) Vitamin B'],
 ['invalid multi-token inline answer', first+' 答案: BC'],
 ['invalid numeric multi-token answer', first+' 答案: 12'],
 ['contradictory leading and inline answers', '(A) '+first+' 答案: B'],
 ['contradictory answer table and inline answers', first+' 答案: A\n標準答案:\n1. B'],
 ['duplicate answer table entries', first+'\n標準答案:\n1. A\n1. B'],
 ['duplicate identical answer table entries', first+'\n標準答案:\n1. A\n1. A'],
 ['invalid answer table token', first+'\n標準答案:\n1. BC'],
 ['multiple inline answers', first+' 答案: A 答案: B'],
 ]) test(name,()=>{const r=text(input);assert.equal(r.questions.length,0);assert.equal(r.blocked,true);});
test('valid explicit answer retains option suffix',()=>{const r=text('1. Pick? (A) Red (B) Vitamin B 答案: B');assert.equal(r.blocked,false);assert.deepEqual(r.questions[0].options,['Red','Vitamin B']);assert.equal(r.questions[0].answerIndex,1);});
test('valid leading answer remains attached',()=>{const r=text('  (A) '+first);assert.equal(r.questions[0].answerIndex,0);assert.equal(r.blocked,false);});
test('equivalent leading, inline and key answer formats agree',()=>{const r=text('(B) '+first+' 答案: 2\n標準答案:\n1. B');assert.equal(r.questions[0].answerIndex,1);assert.equal(r.blocked,false);});
test('inline standard-answer label is not an answer table',()=>assert.equal(text(first+' 標準答案: B').questions[0].answerIndex,1));
test('orphan answer table entry blocks import',()=>assert.equal(text(first+'\n標準答案:\n1. B\n2. A').blocked,true));
test('18 missing numbers are reported and block import',()=>{const r=text(first+' 答案: A\n20. Pick? (A) Red (B) Blue 答案: B');assert.equal(r.missingNumbers.length,18);assert.equal(r.blocked,true);assert.throws(()=>parseQuestionsFromText(first+' 答案: A\n20. Pick? (A) Red (B) Blue 答案: B'));});
test('no answer in spatial boolean row is not inferred from last word',()=>assert.equal(build(1,'Model X','','','',0),null));
test('255 invented rows and exact answer indexes',()=>{const r=text(Array.from({length:255},(_,i)=>`${i+1}. Invented shape? (A) Box (B) Circle 答案: ${i%2?'A':'B'}`).join('\n'));assert.equal(r.questions.length,255);assert.equal(r.blocked,false);r.questions.forEach((q,i)=>assert.equal(q.answerIndex,i%2?0:1));});
const item=(str,x,y,width=8)=>({str,x,y,width});
const page=(items,pageNum=1)=>({width:800,height:600,pageNum,items});
const head=[item('Item',20,560),item('content',60,560),item('Ans',360,560)];
const row=(n,y)=>[item(String(n),22,y),item('Invented statement.',60,y),item('O',365,y)];
test('empty PDF page blocks otherwise valid table',()=>{const r=spatial([page([...head,...row(1,500)]),page([],2)]);assert.equal(r.questions.length,1);assert.equal(r.blocked,true);assert.match(r.warnings.join(''),/無文字頁/);});
test('ambiguous spatial row boundary blocks both rows',()=>{const r=spatial([page([...head,...row(1,500),...row(2,400),item('Unassigned',60,450)])]);assert.equal(r.blocked,true);assert.deepEqual(r.rejectedNumbers,[1,2]);});
for(const [name,patch] of [['conflicting answer fields',{answer:'A'}],['invalid second answer field',{answer:'BC'}],['reserved ID constructor',{id:'constructor'}],['reserved ID __proto__',{id:'__proto__'}],['reserved ID toString',{id:'toString'}],['explicit null ID',{id:null}],['invalid source number',{sourceNumber:0}]]) test(name,()=>assert.throws(()=>json(JSON.stringify([{...q,...patch}]))));
test('equivalent JSON answers and supplied number are preserved',()=>{const [r]=json(JSON.stringify([{...q,answer:'B',sourceNumber:8}]));assert.equal(r.answerIndex,1);assert.equal(r.sourceNumber,8);});
test('duplicate JSON source number rejects entire array',()=>assert.throws(()=>json(JSON.stringify([{...q,sourceNumber:2},{...q,id:'other',sourceNumber:2}]))));
test('boolean JSON still accepts letter index',()=>assert.equal(json(JSON.stringify([{question:'Invented?',options:['O（正確）','X（錯誤）'],answer:'B'}]))[0].answerIndex,1));
for(const [name,patch] of [['backup aliases not canonical',{questions:[{id:q.id,title:q.question,choices:q.options,answer:'B'}]}],['backup missing stable ID',{questions:[{...q,id:undefined}]}],['backup answer without canonical index',{questions:[{...q,answerIndex:undefined,answer:'B'}]}],['backup wrongCounts array',{wrongCounts:[]}],['backup wrongCounts string',{wrongCounts:''}],['backup malformed explanation',{questions:[{...q,explanation:{}}]}]]) test(name,()=>assert.throws(()=>validateBackup(serializeBackup([{...p,...patch}]),2)));
test('valid canonical backup still round-trips without mutation',()=>assert.deepEqual(validateBackup(serializeBackup([p]),2),[p]));

test('bare true/false suffix is not inferred as a reliable answer',()=>{const r=text('1. Invented model X');assert.equal(r.blocked,true);assert.equal(r.questions.length,0);});
test('explicit boolean answer remains valid',()=>{const r=text('1. Invented statement 答案: X');assert.equal(r.blocked,false);assert.equal(r.questions[0].answerIndex,1);});
test('same-line numbered answer table remains valid',()=>{const r=text(first+'\n答案表: 1. B');assert.equal(r.blocked,false);assert.equal(r.questions[0].answerIndex,1);});
test('legacy explicit answer marker without colon remains valid',()=>{const r=text(first+' 答案 B');assert.equal(r.blocked,false);assert.equal(r.questions[0].answerIndex,1);});

test('a revised question mentioning deletion is not a deletion status',()=>{const q=build(1,'Invented original','1','應刪除何種合成圖形？ (A) Box (B) Circle','B',0);assert.equal(q.answerIndex,1);assert.match(q.question,/刪除/);});
test('unrecognized text produces a blocking diagnostic',()=>{const r=text('Invented unnumbered statement');assert.equal(r.blocked,true);assert.match(r.warnings.join(''),/題號/);});

// P0-02-FIX: regressions from manual acceptance, synthetic only.
const manualA = '1. 下列哪一個是圓形？\n(A) 正方形\n(B) 圓形\n(C) 三角形\n答案：B\n\n2. 1+1 等於多少？\n(A) 2\n(B) 3\n(C) 4\n答案：A';
test('manual A: numeric-leading stem preserves both source numbers, all choices and exact answers',()=>{
  const r=text(manualA);assert.equal(r.blocked,false);assert.deepEqual(r.questions.map(q=>[q.sourceNumber,q.question,q.options,q.answerIndex]),[[1,'下列哪一個是圓形？',['正方形','圓形','三角形'],1],[2,'1+1 等於多少？',['2','3','4'],0]]);
});
for (const stem of ['2026 年共有幾個月？','3.14 是哪個數？','1 + 1 等於多少？']) test('numeric stem preserved: '+stem,()=>{const r=text(`1. ${stem}\n(A) Alpha\n(B) Beta\n答案：A`);assert.equal(r.blocked,false);assert.equal(r.questions[0].question,stem);assert.equal(r.questions[0].answerIndex,0);});
for (const choices of ['\n(A) 2 m\n(B) 3 m',' (A) 2 m (B) 3 m','\n(A) 3.14 m\n(B) 4.25 m']) test('numeric choices preserved: '+choices,()=>{const r=text(`1. Which distance?${choices}\n答案：B`);assert.equal(r.blocked,false);assert.equal(r.questions.length,1);assert.equal(r.questions[0].options.length,2);assert.equal(r.questions[0].answerIndex,1);assert.deepEqual(r.questions[0].options,choices.includes('3.14')?['3.14 m','4.25 m']:['2 m','3 m']);});
test('explicit numbered same-line boundary still works',()=>{const r=text('1. Pick? (A) Box (B) Circle 答案: B 2. Other? (A) Cone (B) Ball 答案: A');assert.equal(r.blocked,false);assert.deepEqual(r.questions.map(q=>[q.sourceNumber,q.answerIndex]),[[1,1],[2,0]]);});
test('manual A with missing number still blocked',()=>{const r=text(manualA.replace('2. 1+1','3. 1+1'));assert.equal(r.blocked,true);assert.deepEqual(r.missingNumbers,[2]);});
test('manual A with missing answer still blocked',()=>{const r=text(manualA.replace('答案：A',''));assert.equal(r.blocked,true);assert.deepEqual(r.rejectedNumbers,[2]);});
