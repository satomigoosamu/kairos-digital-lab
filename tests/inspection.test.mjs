import test from 'node:test';
import assert from 'node:assert/strict';
import {newChecklist,buildHandoff,validateChecklist,decodeChecklist,encodeChecklist,MAX_ROWS} from '../src/modules/inspection/inspection.mjs';
test('new checklist never labels untouched items completed',()=>{
 const a=newChecklist(); assert.ok(a.rows.every(r=>r.status==='pending'));
 assert.match(buildHandoff(a),/已完成 0 項｜待追蹤 0 項｜未檢 2 項/);
 assert.deepEqual(decodeChecklist(null),newChecklist());
});
test('handoff prioritizes follow-up and preserves multiline plain-text notes',()=>{
 const a=newChecklist();a.title='合成巡檢';a.rows[0].status='done';a.rows[1].status='followup';a.rows[1].note='待確認\r\n第二行';
 const text=buildHandoff(a);
 assert.match(text,/已完成 1 項｜待追蹤 1 項｜未檢 0 項/);
 assert.match(text,/【待追蹤】\n・記錄現場觀察\n  待確認\n  第二行/);
 assert.ok(text.indexOf('【待追蹤】')<text.indexOf('【已完成】'));
});
test('local snapshot round-trips reviewed fields and drops unknown data',()=>{
 const a=newChecklist();a.untrusted='unused';a.rows[0].extra='<b>unused</b>';a.rows[0].note='<b>純文字</b>';
 assert.deepEqual(decodeChecklist(encodeChecklist(a)),validateChecklist(a));
 assert.doesNotMatch(encodeChecklist(a),/unused/);
});
test('bad status, invalid schema, repetition, outsize notes and too many items fail closed',()=>{
 const a=newChecklist();
 for(const corrupt of [
  {...a,version:2}, {...a,rows:[a.rows[0],a.rows[0]]}, {...a,rows:[{...a.rows[0],status:'__proto__'}]},
  {...a,rows:[{...a.rows[0],note:'A'.repeat(241)}]}, {...a,rows:Array(MAX_ROWS+1).fill(a.rows[0])},
  {...a,title:'A\nB'}
 ]) assert.throws(()=>encodeChecklist(corrupt));
 assert.throws(()=>decodeChecklist('{'));
 assert.throws(()=>buildHandoff({...a,rows:[]}),/至少/);
 assert.throws(()=>buildHandoff({...a,rows:[{...a.rows[0],label:' '}]}),/名稱/);
});
