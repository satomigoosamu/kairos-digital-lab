import test from 'node:test';
import assert from 'node:assert/strict';
import { totalOffer, formatCents, compareUnitPrices, OfferError } from '../src/modules/business/offerComparison.mjs';
test('8.5 折, direct off, second-item and bundles preserve exact totals',()=>{
 const percent=totalOffer({mode:'percent',price:'150',count:'2',fold:'8.5'});
 const off=totalOffer({mode:'off',price:'150',count:'2',off:'50'});
 const second=totalOffer({mode:'second',price:'150',fold:'5',count:'7777'});
 const bundle=totalOffer({mode:'bundle',count:'3',bundle:'330'});
 assert.deepEqual([percent.total,off.total,second.total,bundle.total],[25500n,25000n,22500n,33000n]);
 assert.equal(second.count,2n);
 assert.equal(compareUnitPrices(second,bundle),'b');
 assert.equal(formatCents(bundle.average),'110.00');
});
test('rounded display does not produce a false tie or wrong sign',()=>{
 const cheap=totalOffer({mode:'bundle',count:'3',bundle:'1.00'});
 const other=totalOffer({mode:'bundle',count:'3',bundle:'0.99'});
 assert.equal(formatCents(cheap.average),formatCents(other.average));
 assert.equal(compareUnitPrices(cheap,other),'b');
 assert.equal(compareUnitPrices(other,{total:33n,count:1n}),'tie');
 assert.equal(totalOffer({mode:'percent',price:'0.03',count:'1',fold:'5'}).total,2n);
});
test('invalids are explicit and fullwidth / free / maximum values stay valid',()=>{
 assert.equal(totalOffer({mode:'off',price:'１００',count:'２',off:'２００'}).total,0n);
 assert.equal(formatCents(totalOffer({mode:'bundle',bundle:'999999999999.99',count:'9999'}).total),'999,999,999,999.99');
 for(const offer of [
  {mode:'off',price:'0',count:'2',off:'1'},
  {mode:'bundle',count:'0',bundle:'10'},
  {mode:'bundle',count:'10000',bundle:'0'},
  {mode:'percent',count:'1',price:'3',fold:'10.01'},
  {mode:'second',price:'400',fold:'5.555'},
  {mode:'percent',price:'1e3',count:'2',fold:'4'},
  {mode:'__proto__'},
 ]) assert.throws(()=>totalOffer(offer),OfferError);
});
