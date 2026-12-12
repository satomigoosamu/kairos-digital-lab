import test from 'node:test';
import assert from 'node:assert/strict';
import {interpretContext as q} from './context.mjs';
const fixtures=[
 ['近期適合轉職嗎？','轉職與去留'],['面試有沒有機會','面試與求職'],['該怎麼談加薪','升遷與薪資'],
 ['我想復合','關係修復'],['對方已讀不回怎麼辦','聯絡與回覆'],['關係要進到同居嗎','承諾與相處'],
 ['團隊有同事一直不交接','合作與分工'],['這個專案交付卡了','專案與進度'],
 ['考試怎麼準備','學習與考試'],['要搬家嗎','搬遷與變動'],['要怎麼抓預算','金錢與資源'],['兩個選項怎麼選','選擇與取捨']
];
for(const [text,focus] of fixtures)test(focus,()=>{
 const n=q(text,'general','near',2,'lovers'),f=q(text,'general','future',2,'lovers');
 assert.equal(n.focus,focus);assert(n.matched);assert.match(n.period,/7 天/);assert.match(f.period,/1–3 個月/);assert.notEqual(n.line,f.line);
});
test('same question uses card, orientation and position',()=>{
 const a=q('轉職','work','near',2,'lovers'),b=q('轉職','work','near',2,'tower','reversed'),c=q('轉職','work','near',1,'lovers');
 assert.notEqual(a.bridge,b.bridge);assert(b.bridge.includes('逆位'));assert.notEqual(a.line,c.line);
});
test('does not invent intent on fallback; trim and cap',()=>{
 const a=q('   ','work','near'), b=q('例'.repeat(150),'love','other');
 assert.equal(a.question,'');assert.equal(a.focus,'工作方向');assert.equal(b.question.length,120);assert(!b.matched);
});
