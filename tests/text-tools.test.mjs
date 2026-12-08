import test from 'node:test';
import assert from 'node:assert/strict';
import {diffLines, tidyText, MAX_TEXT_LINES, MAX_TEXT_CHARS} from '../src/modules/text/textTools.mjs';

test('trailing cleanup preserves indentation, CJK, emojis, and blank lines until requested',()=>{
  const original='  A 念📎 \t\r\n\u3000\r\n\tB\u00a0\r\n';
  assert.equal(tidyText(original),'  A 念📎\n\n\tB\n');
  assert.equal(tidyText(original,{dropBlank:true}),'  A 念📎\n\tB');
});
test('spacing choices are independent and existing line endings normalize',()=>{
  assert.equal(tidyText('a  \rb  ',{trimTrailing:false,dropBlank:true}),'a  \nb  ');
  assert.equal(tidyText('  \n  ',{dropBlank:true}),'');
  assert.equal(tidyText('Ａ  B\u200d',{trimTrailing:true}),'Ａ  B\u200d');
});
test('line diff reports both versions with their respective line numbers and ignores equal lines',()=>{
  assert.deepEqual(diffLines('same\r\nold\r\nend','same\nnew\nend\nlast'),{removed:1,added:2,changes:[
    {kind:'remove',line:2,text:'old'},{kind:'add',line:2,text:'new'},{kind:'add',line:4,text:'last'},
  ]});
});
test('empty, duplicate, line shift, and final newline are handled without false matches',()=>{
  assert.deepEqual(diffLines('', ''),{changes:[],added:0,removed:0});
  assert.deepEqual(diffLines('','x').changes,[{kind:'add',line:1,text:'x'}]);
  assert.deepEqual(diffLines('x\na\na','a\na').changes,[{kind:'remove',line:1,text:'x'}]);
  assert.deepEqual(diffLines('x','x\n').changes,[{kind:'add',line:2,text:''}]);
});
test('bounded comparison rejects oversize or invalid text before processing both inputs',()=>{
  assert.throws(()=>tidyText('a'.repeat(MAX_TEXT_CHARS+1)),/20,000/);
  assert.throws(()=>diffLines('', 'a\n'.repeat(MAX_TEXT_LINES)),/400/);
  assert.throws(()=>diffLines(null,''), TypeError);
  assert.equal(diffLines('a\n'.repeat(MAX_TEXT_LINES-1)+'a','b\n'.repeat(MAX_TEXT_LINES-1)+'b').changes.length,800);
});
